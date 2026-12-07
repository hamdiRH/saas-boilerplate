import { check, sleep } from 'k6';
import http from 'k6/http';

const BASE = __ENV.BASE_URL;
const ORG = __ENV.LOAD_ORG_SLUG || 'demo';

if (!BASE) {
  throw new Error('BASE_URL is required');
}

export const options = {
  scenarios: {
    marketing: {
      executor: 'constant-vus',
      vus: 25,
      duration: '2m',
      exec: 'marketing',
      tags: { scenario: 'marketing' },
    },
    signin_page: {
      executor: 'constant-vus',
      vus: 10,
      duration: '2m',
      exec: 'signInPage',
      tags: { scenario: 'signin_page' },
    },
    dashboard: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '30s', target: 50 },
        { duration: '2m', target: 50 },
        { duration: '20s', target: 0 },
      ],
      exec: 'dashboard',
      tags: { scenario: 'dashboard' },
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
    'http_req_duration{scenario:dashboard}': ['p(95)<500'],
    'http_req_duration{scenario:signin_page}': ['p(95)<500'],
    'http_req_duration{scenario:marketing}': ['p(95)<300'],
  },
};

export function setup() {
  const response = http.post(
    `${BASE}/api/auth/sign-in/email`,
    JSON.stringify({ email: __ENV.LOAD_EMAIL, password: __ENV.LOAD_PASSWORD }),
    { headers: { 'Content-Type': 'application/json', Origin: BASE } },
  );
  if (response.status !== 200) {
    throw new Error(`Sign-in failed (${response.status}): ${response.body}`);
  }

  const cookie = Object.entries(response.cookies)
    .map(([name, list]) => `${name}=${list[0].value}`)
    .join('; ');
  return { cookie };
}

export function marketing() {
  for (const path of ['/', '/pricing', '/fr']) {
    const response = http.get(`${BASE}${path}`, { tags: { name: `marketing ${path}` } });
    check(response, { 'marketing 200': (r) => r.status === 200 });
    sleep(1);
  }
}

export function signInPage() {
  const response = http.get(`${BASE}/sign-in`, { tags: { name: 'sign-in page' } });
  check(response, { 'sign-in page 200': (r) => r.status === 200 });
  sleep(1);
}

export function dashboard(data) {
  const params = (name) => ({ headers: { Cookie: data.cookie }, tags: { name } });
  const pages = [
    ['dashboard overview', `/dashboard/${ORG}`],
    ['projects list', `/dashboard/${ORG}/projects`],
    ['projects search', `/dashboard/${ORG}/projects?q=a`],
    ['members', `/dashboard/${ORG}/members`],
  ];

  for (const [name, path] of pages) {
    const response = http.get(`${BASE}${path}`, params(name));
    check(response, { [`${name} 200`]: (r) => r.status === 200 });
    sleep(1);
  }
}
