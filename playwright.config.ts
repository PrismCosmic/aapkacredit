import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 45_000,
  expect: {
    timeout: 10_000,
  },
  use: {
    baseURL: "http://127.0.0.1:3100",
    channel: process.env.CI ? undefined : "chrome",
    headless: true,
    trace: "off",
  },
  projects: [
    {
      name: "mobile",
      use: { viewport: { width: 375, height: 812 } },
    },
    {
      name: "tablet",
      use: { viewport: { width: 768, height: 1024 } },
    },
    {
      name: "desktop",
      use: { viewport: { width: 1440, height: 900 } },
    },
  ],
  webServer: {
    command: "npx next start -p 3100",
    url: "http://127.0.0.1:3100/calculator",
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      ADMIN_DISCONNECTED_MODE: "true",
      JWT_SECRET: "aapkacredit-production-secret-key-must-override",
      RAZORPAY_KEY_ID: "rzp_test_1DP5mmOlF5G5ag",
      RAZORPAY_KEY_SECRET: "test_razorpay_secret_key_for_ci",
      NEXT_PUBLIC_RAZORPAY_KEY_ID: "rzp_test_1DP5mmOlF5G5ag",
    },
  },
});
