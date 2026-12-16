import { defineConfig } from "@playwright/test";

const PORT = 5273;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  reporter: "list",
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    channel: "chrome", // The installed browser, so nothing has to be downloaded.
    trace: "retain-on-failure",
  },
  // Tests the production build. This also works while `npm run dev` is running.
  webServer: {
    command: `npm run build && npx vite preview --host 127.0.0.1 --port ${PORT} --strictPort`,
    port: PORT,
    reuseExistingServer: false,
  },
});
