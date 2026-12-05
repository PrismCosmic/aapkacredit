import assert from "node:assert/strict";
import test from "node:test";
import { calculateEmiBreakdown } from "../emi.ts";

test("returns principal / months with zero interest when rate is 0%", () => {
  const res = calculateEmiBreakdown(120000, 0, 1);
  assert.equal(res.emi, 10000);
  assert.equal(res.totalInterest, 0);
  assert.equal(res.totalPayment, 120000);
});

test("returns zero EMI when principal or tenure is 0", () => {
  assert.deepEqual(calculateEmiBreakdown(0, 10.5, 5), {
    emi: 0,
    totalInterest: 0,
    totalPayment: 0,
  });
  assert.deepEqual(calculateEmiBreakdown(100000, 10.5, 0), {
    emi: 0,
    totalInterest: 0,
    totalPayment: 100000,
  });
});

test("calculates accurate EMI at minimum slider boundary (10,000, 5%, 1 yr)", () => {
  const res = calculateEmiBreakdown(10000, 5, 1);
  assert.ok(Math.abs(res.emi - 856.07) < 0.01);
  assert.ok(Math.abs(res.totalPayment - res.emi * 12) < 0.01);
  assert.ok(Math.abs(res.totalInterest - (res.totalPayment - 10000)) < 0.01);
});

test("calculates accurate EMI at maximum slider boundary (50,00,000, 30%, 30 yrs)", () => {
  const res = calculateEmiBreakdown(5000000, 30, 30);
  assert.ok(Math.abs(res.emi - 125017.23) < 0.01);
  assert.ok(Math.abs(res.totalPayment - res.emi * 360) < 0.01);
  assert.ok(Math.abs(res.totalInterest - (res.totalPayment - 5000000)) < 0.01);
});
