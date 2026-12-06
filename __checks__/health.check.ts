import { ApiCheck, AssertionBuilder } from 'checkly/constructs';

const baseUrl = process.env.CHECKLY_BASE_URL ?? 'https://your-app.example.com';

export const healthCheck = new ApiCheck('health-endpoint', {
  name: 'API · /api/health',
  degradedResponseTime: 800,
  maxResponseTime: 3000,
  request: {
    method: 'GET',
    url: new URL('/api/health', baseUrl).toString(),
    assertions: [
      AssertionBuilder.statusCode().equals(200),
      AssertionBuilder.jsonBody('$.status').equals('ok'),
      AssertionBuilder.jsonBody('$.db').equals('ok'),
    ],
  },
});
