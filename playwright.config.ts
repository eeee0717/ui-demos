import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/browser",
  use: {
    baseURL: "http://127.0.0.1:4175/ui-demos/",
    channel: process.env.PLAYWRIGHT_CHANNEL,
  },
  webServer: {
    command: "bun run preview --host 127.0.0.1 --port 4175 --strictPort --base /ui-demos/",
    url: "http://127.0.0.1:4175/ui-demos/",
  },
});
