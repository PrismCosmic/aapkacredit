import crypto from "node:crypto";
import { expect, test } from "@playwright/test";
import { SignJWT } from "jose";

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "aapkacredit-production-secret-key-must-override"
);
const RAZORPAY_SECRET =
  process.env.RAZORPAY_KEY_SECRET || "test_razorpay_secret_key_for_ci";

async function mintJwt(payload: Record<string, unknown>): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("2h")
    .sign(JWT_SECRET);
}

test.describe("AapkaCredit Web E2E Across Viewports", () => {
  test("EMI calculator updates interactively with zero overflow", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/calculator", { waitUntil: "networkidle" });
    await expect(
      page.getByText("Equated Monthly Installment", { exact: true })
    ).toBeVisible();
    await expect(page.getByText("₹10,747")).toBeVisible();

    const principalSlider = page.locator('input[type="range"]').first();
    await principalSlider.waitFor({ state: "visible" });
    await expect(async () => {
      await principalSlider.fill("1000000");
      await expect(page.getByText("₹21,494")).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: 10_000 });

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(overflow).toBe(false);
    expect(errors).toEqual([]);
  });

  test("Borrower login, apply page render, and Razorpay test-mode checkout verification", async ({
    page,
    context,
  }) => {
    // 1. Unauthenticated visit to protected apply route redirects to login
    await page.goto("/user/apply");
    await expect(page).toHaveURL(/\/user\/login/);
    await expect(page.locator('input[type="tel"]').first()).toBeVisible();

    // 2. Authenticate browser context as customer
    const customerToken = await mintJwt({ sub: "cust-qa-1", role: "customer" });
    await context.addCookies([
      {
        name: "customer_session",
        value: customerToken,
        domain: "127.0.0.1",
        path: "/",
      },
    ]);

    // 3. Apply page renders cleanly when authenticated
    await page.goto("/user/apply", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/user\/apply/);

    // 4. Checkout page renders with mocked portal loan and verifies Razorpay test signature endpoint
    await page.route("**/api/portal/users/me", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            full_name: "QA Borrower",
            email: "qa@aapkacredit.com",
            mobile_number: "9876543210",
          },
        }),
      });
    });
    await page.route("**/api/portal/loans", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            loans: [
              {
                id: "loan-qa-1001",
                status: "ACTIVE",
                title: "Instant Personal Loan",
                approved_amount: 50000,
                loan_amount: 50000,
                emi_amount: 4500,
              },
            ],
          },
        }),
      });
    });

    await page.goto("/user/checkout", { waitUntil: "domcontentloaded" });
    await expect(page.getByText("Repayment & Fee Checkout")).toBeVisible();
    await expect(page.getByText("Monthly EMI")).toBeVisible();
    await expect(page.getByText("Processing / Assessment Fee")).toBeVisible();

    // Toggle to Processing Fee and verify Razorpay HMAC verification API in test mode
    await page.getByText("Processing / Assessment Fee").click();
    const orderId = "order_test_qa_001";
    const paymentId = "pay_test_qa_001";
    const validSig = crypto
      .createHmac("sha256", RAZORPAY_SECRET)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    const okRes = await page.request.post("/api/verify-payment", {
      data: {
        razorpay_order_id: orderId,
        razorpay_payment_id: paymentId,
        razorpay_signature: validSig,
      },
    });
    expect(okRes.status()).toBe(200);
    const okJson = await okRes.json();
    expect(okJson.status).toBe("success");

    const badRes = await page.request.post("/api/verify-payment", {
      data: {
        razorpay_order_id: orderId,
        razorpay_payment_id: paymentId,
        razorpay_signature: "tampered_sig",
      },
    });
    expect(badRes.status()).toBe(400);
  });

  test("Admin subadmin RBAC route rejects customer JWT and renders default-deny modal for admin", async ({
    page,
    context,
  }) => {
    // 1. Customer JWT trying to open /admindashboard/subadmins must redirect to admin login
    const customerToken = await mintJwt({ sub: "cust-qa-2", role: "customer" });
    await context.addCookies([
      {
        name: "admin_session",
        value: customerToken,
        domain: "127.0.0.1",
        path: "/",
      },
    ]);
    await page.goto("/admindashboard/subadmins");
    await expect(page).toHaveURL(/\/admindashboard\/login/);

    // 2. Super Admin JWT accesses RBAC subadmin screen & checks permissions default false
    await context.clearCookies();
    const adminToken = await mintJwt({ sub: "admin-001", role: "admin" });
    await context.addCookies([
      {
        name: "admin_session",
        value: adminToken,
        domain: "127.0.0.1",
        path: "/",
      },
      {
        name: "admin_meta",
        value: JSON.stringify({ username: "admin", role: "admin" }),
        domain: "127.0.0.1",
        path: "/",
      },
    ]);

    await page.goto("/admindashboard/subadmins", { waitUntil: "domcontentloaded" });
    await expect(
      page.getByText("Staff & Sub-Administrator Access Control (RBAC)")
    ).toBeVisible();
    await page.getByRole("button", { name: /Add New Sub-Admin/i }).click();
    await expect(page.getByText("Create Staff Sub-Admin Account")).toBeVisible();

    const checkboxes = page.locator('[role="dialog"] [role="checkbox"]');
    const count = await checkboxes.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i++) {
      await expect(checkboxes.nth(i)).toHaveAttribute("aria-checked", "false");
    }
  });
});
