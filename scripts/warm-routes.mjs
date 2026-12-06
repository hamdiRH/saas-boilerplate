import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import net from 'node:net';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

const ROUTE_FILE = /^(?:page|route)\.(?:js|jsx|ts|tsx)$/u;
const COMPILE_ERROR =
  /Failed to compile|Build Error|Module not found|Parsing ecmascript source code failed|Turbopack build failed|Webpack build failed|Type error:/iu;
const SERVER_READY_TIMEOUT_MS = 120_000;
const ROUTE_TIMEOUT_MS = 120_000;

const require = createRequire(import.meta.url);
const nextCli = require.resolve('next/dist/bin/next');

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  const childDirectories = [];

  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (!entry.name.startsWith('_')) {
        childDirectories.push(fullPath);
      }
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }

  const nestedFiles = await Promise.all(childDirectories.map(walk));
  return [...files, ...nestedFiles.flat()];
}

function routeUrlFromFile(appDirectory, filePath) {
  const relativePath = path.relative(appDirectory, filePath);
  const segments = relativePath.split(path.sep);
  const fileName = segments.pop();
  if (!fileName || !ROUTE_FILE.test(fileName)) {
    return null;
  }

  const routeSegments = segments.filter(
    (segment) => !(segment.startsWith('(') && segment.endsWith(')')) && !segment.startsWith('@'),
  );
  if (routeSegments[0] === '[locale]') {
    routeSegments.shift();
  }

  const urlSegments = [];
  for (const segment of routeSegments) {
    if (/^\[\[\.\.\.[^\]]+\]\]$/u.test(segment)) {
      continue;
    }
    if (/^\[\.\.\.[^\]]+\]$/u.test(segment)) {
      urlSegments.push('route-warming');
    } else if (/^\[[^\]]+\]$/u.test(segment)) {
      urlSegments.push('route-warming');
    } else {
      urlSegments.push(segment);
    }
  }

  return `/${urlSegments.join('/')}`;
}

export async function discoverRoutes(appDirectory) {
  const routes = new Set();

  for (const filePath of await walk(appDirectory)) {
    const route = routeUrlFromFile(appDirectory, filePath);
    if (route !== null) {
      routes.add(route);
    }
  }

  return [...routes].toSorted();
}

async function findAvailablePort() {
  const server = net.createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Could not determine an available local port.');
  }
  const { port } = address;
  const closed = once(server, 'close');
  server.close();
  await closed;
  return port;
}

async function waitForServer(baseUrl, child, exited) {
  const deadline = Date.now() + SERVER_READY_TIMEOUT_MS;

  // Readiness and retry waits must stay sequential.
  // eslint-disable no-await-in-loop
  while (Date.now() < deadline) {
    if (child.exitCode !== null || child.signalCode !== null) {
      const { code, signal } = await exited;
      throw new Error(`next dev exited before becoming ready (code ${code}, signal ${signal}).`);
    }

    try {
      const response = await fetch(baseUrl, {
        redirect: 'manual',
        signal: AbortSignal.timeout(10_000),
      });
      if (response.body) {
        for await (const _chunk of response.body) {
          // Wait for the initial render to finish before warming the remaining routes.
        }
      }
      return;
    } catch {
      await delay(500);
    }
  }
  // eslint-enable no-await-in-loop

  throw new Error(`next dev did not become ready within ${SERVER_READY_TIMEOUT_MS} ms.`);
}

async function warmRoute(baseUrl, route) {
  const startedAt = Date.now();
  const response = await fetch(new URL(route, baseUrl), {
    redirect: 'manual',
    signal: AbortSignal.timeout(ROUTE_TIMEOUT_MS),
  });

  if (response.body) {
    for await (const _chunk of response.body) {
      // Consume the response so streaming renders finish before moving to the next route.
    }
  }

  return { route, status: response.status, durationMs: Date.now() - startedAt };
}

function startNextDev(port, compileErrors) {
  const child = spawn(
    process.execPath,
    [nextCli, 'dev', '--hostname', '127.0.0.1', '--port', String(port)],
    { stdio: ['ignore', 'pipe', 'pipe'] },
  );
  let pendingOutput = '';

  const handleOutput = (chunk, stream) => {
    const text = chunk.toString();
    process[stream].write(text);
    pendingOutput += text;
    const lines = pendingOutput.split(/\r?\n/u);
    pendingOutput = lines.pop() ?? '';

    for (const line of lines) {
      if (COMPILE_ERROR.test(line)) {
        compileErrors.add(line.trim());
      }
    }
  };

  child.stdout.on('data', (chunk) => handleOutput(chunk, 'stdout'));
  child.stderr.on('data', (chunk) => handleOutput(chunk, 'stderr'));

  const exited = once(child, 'close').then(([code, signal]) => ({ code, signal }));

  return { child, exited };
}

async function stopNextDev(child) {
  if (child.exitCode !== null || child.signalCode !== null) {
    return;
  }

  const closed = once(child, 'close');
  child.kill('SIGINT');
  const didClose = await Promise.race([closed.then(() => true), delay(5000).then(() => false)]);
  if (!didClose) {
    child.kill('SIGKILL');
    await closed;
  }
}

async function main() {
  const appDirectory = path.resolve('src', 'app');
  const routes = await discoverRoutes(appDirectory);
  if (routes.length === 0) {
    throw new Error(`No page or route-handler files found under ${appDirectory}.`);
  }

  const port = await findAvailablePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  const compileErrors = new Set();
  const { child, exited } = startNextDev(port, compileErrors);
  const failures = [];

  console.log(`Starting next dev at ${baseUrl}`);

  try {
    await waitForServer(baseUrl, child, exited);
    console.log(`Server ready. Warming ${routes.length} routes.`);

    for (const [index, route] of routes.entries()) {
      try {
        // Warm one route at a time to avoid overwhelming the dev compiler.
        // eslint-disable-next-line no-await-in-loop
        const result = await warmRoute(baseUrl, route);
        const mark = result.status < 500 ? '✓' : '✗';
        console.log(
          `${mark} [${index + 1}/${routes.length}] ${route} — HTTP ${result.status} (${result.durationMs} ms)`,
        );
        if (result.status >= 500) {
          failures.push(`${route} returned HTTP ${result.status}`);
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        console.error(`✗ [${index + 1}/${routes.length}] ${route} — ${message}`);
        failures.push(`${route}: ${message}`);
      }
    }
  } finally {
    await stopNextDev(child);
  }

  if (compileErrors.size > 0) {
    console.error('\nCompilation diagnostics:');
    for (const diagnostic of compileErrors) {
      console.error(`- ${diagnostic}`);
    }
    failures.push(`${compileErrors.size} compilation diagnostic(s)`);
  }

  if (failures.length > 0) {
    console.error(`\nRoute warming finished with ${failures.length} failure(s).`);
    for (const failure of failures) {
      console.error(`- ${failure}`);
    }
    process.exitCode = 1;
    return;
  }

  console.log(`\nRoute warming complete: ${routes.length} routes compiled successfully.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    await main();
  } catch (error) {
    console.error('Route warming failed:', error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
