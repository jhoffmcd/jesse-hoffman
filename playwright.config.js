import { defineConfig } from '@playwright/test';
import path from 'node:path';

export default defineConfig({
  testDir: './verification/browser',
  timeout: 60000,
  workers: 1,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { browserName: 'chromium', trace: 'retain-on-failure' },
  webServer: [
    {
      command: 'node verify.cjs --serve',
      env: {
        VERIFY_PORT: '4180',
        VERIFY_SOURCE_ROOT: path.resolve(
          process.env.VERIFY_BASE_ROOT || '.verification/baseline'
        ),
      },
      url: 'http://127.0.0.1:4180',
      timeout: 30000,
    },
    {
      command: 'node verify.cjs --serve',
      env: { VERIFY_PORT: '4181' },
      url: 'http://127.0.0.1:4181',
      timeout: 30000,
    },
  ],
});
