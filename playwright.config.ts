import { defineConfig, devices } from '@playwright/test';

const serverPort = 8793;
const webPort = 8794;
const database = `/tmp/notes-altura-e2e-${process.pid}.db`;

export default defineConfig({
  fullyParallel: false,
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  reporter: 'list',
  testDir: 'e2e',
  use: { baseURL: `http://127.0.0.1:${webPort}`, trace: 'retain-on-failure' },
  webServer: [
    {
      command: 'npx tsx server/index.ts',
      env: { NOTES_DB: database, PORT: String(serverPort) },
      reuseExistingServer: false,
      url: `http://127.0.0.1:${serverPort}/fate`,
      ignoreHTTPSErrors: true,
    },
    {
      command: `npx vite --host 127.0.0.1 --port ${webPort} --strictPort`,
      env: { PORT: String(serverPort) },
      reuseExistingServer: false,
      url: `http://127.0.0.1:${webPort}`,
    },
  ],
  workers: 1,
});
