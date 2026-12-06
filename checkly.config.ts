import { defineConfig } from 'checkly';
import { Frequency } from 'checkly/constructs';

export default defineConfig({
  projectName: 'Nexora',
  logicalId: 'nexora-saas-boilerplate',
  checks: {
    frequency: Frequency.EVERY_10M,
    locations: ['eu-west-1', 'us-east-1'],
    runtimeId: '2026.04',
    checkMatch: '__checks__/**/*.check.ts',
    browserChecks: { testMatch: '__checks__/**/*.spec.ts' },
  },
  cli: { runLocation: 'eu-west-1' },
});
