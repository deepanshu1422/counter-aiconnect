import { defineConfig } from '@playwright/test';

const baseURL = process.env.E2E_URL ?? 'http://localhost:4710';

export default defineConfig({
  testDir: 'e2e',
  use: { baseURL },
  webServer: process.env.E2E_URL ? undefined : {
    command: 'npm run start', url: baseURL, env: { SESSION_SECRET: 'e2e-secret' }, reuseExistingServer: false,
  },
});
