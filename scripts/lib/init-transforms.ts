export type Accent = 'neutral' | 'blue' | 'green';

export interface Answers {
  name: string;
  slug: string;
  description: string;
  repoUrl: string;
  owner: string;
  repoName: string;
  locale: string;
  accent: Accent;
}

export type Files = Record<string, string>;

export const TEMPLATE_OWNER = 'hamdiRH';
export const TEMPLATE_REPO = 'saas-boilerplate';

export const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFKD')
    .replaceAll(/[̀-ͯ]/gu, '')
    .replaceAll(/[^a-z0-9]+/gu, '-')
    .replaceAll(/^-+|-+$/gu, '');

export function parseRepoUrl(url: string): { owner: string; repoName: string } | null {
  const match = /github\.com[/:][^/\s]+\/[^/\s]+?(?:\.git)?\/?$/u.exec(url.trim());
  if (!match) {
    return null;
  }
  const path = match[0].replace(/^github\.com[/:]/u, '').replace(/(?:\.git)?\/?$/u, '');
  const [owner, repoName] = path.split('/');
  return owner && repoName ? { owner, repoName } : null;
}

const formatValue = (value: string) =>
  /[\s#"']/u.test(value) ? `"${value.replaceAll('"', '')}"` : value;

export function setLine(text: string, key: string, value: string): string {
  const pattern = new RegExp(String.raw`^#?[ \t]*${key}=(?:"[^"]*"|[^\s#]*)(?<rest>.*)$`, 'mu');
  if (!pattern.test(text)) {
    return `${text.replace(/\n*$/u, '\n')}${key}=${formatValue(value)}\n`;
  }
  return text.replace(pattern, (...args: unknown[]) => {
    const { rest } = args.at(-1) as { rest: string };
    return `${key}=${formatValue(value)}${rest}`;
  });
}

function replaceBlock(text: string, tag: string, content: string): string {
  const pattern = new RegExp(
    String.raw`(?<open><!-- init:${tag} -->\n)[\s\S]*?(?<close>\n<!-- /init:${tag} -->)`,
    'u',
  );
  return text.replace(pattern, (...args: unknown[]) => {
    const { open, close } = args.at(-1) as { open: string; close: string };
    return `${open}\n${content}\n${close}`;
  });
}

export const PLACEHOLDER_FILES = [
  'README.md',
  'CONTRIBUTING.md',
  'SECURITY.md',
  'LICENSE',
  'NEW_DEVELOPER_GUIDE.md',
  'docs/guides/getting-started.md',
  '.github/CODEOWNERS',
  '.github/ISSUE_TEMPLATE/config.yml',
];

const ENV_FILES = ['.env.example', '.env.development'];

export const INIT_PATHS = [
  'package.json',
  ...PLACEHOLDER_FILES,
  'src/i18n/routing.ts',
  'src/config/brand.ts',
  ...ENV_FILES,
];

export function applyInit(files: Files, answers: Answers): Files {
  const out: Files = { ...files };
  const edit = (path: string, change: (text: string) => string) => {
    const current = out[path];
    if (current !== undefined) {
      out[path] = change(current);
    }
  };
  const target = `${answers.owner}/${answers.repoName}`;

  edit('package.json', (text) => {
    const json = JSON.parse(text);
    json.name = answers.slug;
    json.description = answers.description;
    json.version = '0.0.0';
    json.repository = { type: 'git', url: `git+https://github.com/${target}.git` };
    return `${JSON.stringify(json, null, 2)}\n`;
  });

  edit('README.md', (text) =>
    replaceBlock(
      replaceBlock(text, 'title', `# ${answers.name}`),
      'description',
      `> ${answers.description}`,
    ),
  );

  for (const path of PLACEHOLDER_FILES) {
    edit(path, (text) =>
      text
        .replaceAll('OWNER/REPO', target)
        .replaceAll(`${TEMPLATE_OWNER}/${TEMPLATE_REPO}`, target)
        .replaceAll('@OWNER', `@${answers.owner}`)
        .replaceAll(`@${TEMPLATE_OWNER}`, `@${answers.owner}`)
        .replace(/(?<=Copyright \(c\) \d{4} )(?:OWNER|Hamdi)\b/u, answers.owner),
    );
  }

  edit('src/i18n/routing.ts', (text) =>
    text.replace(/defaultLocale:\s*'[a-zA-Z-]+'/u, `defaultLocale: '${answers.locale}'`),
  );
  edit('src/config/brand.ts', (text) =>
    text.replace(
      /github:\s*(?:undefined|'[^']*')\s+as string \| undefined/u,
      `github: '${answers.repoUrl}' as string | undefined`,
    ),
  );

  for (const path of ENV_FILES) {
    edit(path, (text) =>
      setLine(
        setLine(text, 'NEXT_PUBLIC_APP_NAME', answers.name),
        'NEXT_PUBLIC_ACCENT',
        answers.accent,
      ),
    );
  }
  return out;
}

export function buildEnvLocal(
  existing: string | undefined,
  example: string,
  secret: string,
  answers: Pick<Answers, 'name' | 'accent'>,
): string {
  let text = existing ?? example;
  if (!/^BETTER_AUTH_SECRET=.{32,}/mu.test(text)) {
    text = setLine(text, 'BETTER_AUTH_SECRET', secret);
  }
  text = setLine(text, 'NEXT_PUBLIC_APP_NAME', answers.name);
  return setLine(text, 'NEXT_PUBLIC_ACCENT', answers.accent);
}
