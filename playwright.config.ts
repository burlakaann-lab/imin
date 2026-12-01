import { defineConfig } from "@playwright/test";

const PORT = 3100;

export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  workers: 1, // мок-база це один JSON-файл, паралельні запуски його б затирали
  use: { baseURL: `http://localhost:${PORT}`, channel: "chrome", locale: "en-US" },
  webServer: {
    command: `npx next dev -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    // E2E_LIVE=1 проганяє тести на справжньому Supabase з .env.local, інакше мок-режим.
    env: process.env.E2E_LIVE
      ? {
          ADMIN_EMAILS: "admin@example.com",
          TRACKER_LOGIN: "team",
          TRACKER_PASSWORD: "e2e-pass",
          DEPOSIT_ENABLED: "true",
        }
      : {
          NEXT_PUBLIC_SUPABASE_URL: "",
          NEXT_PUBLIC_SUPABASE_ANON_KEY: "",
          ADMIN_EMAILS: "admin@example.com",
          TRACKER_LOGIN: "team",
          TRACKER_PASSWORD: "e2e-pass",
          DEPOSIT_ENABLED: "true",
        },
  },
});
