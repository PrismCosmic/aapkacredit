export interface EmiBreakdown {
  emi: number;
  totalInterest: number;
  totalPayment: number;
}

export function calculateEmiBreakdown(
  principal: number,
  annualRate: number,
  tenureYears: number
): EmiBreakdown {
  const p = principal;
  const r = annualRate / 12 / 100;
  const n = tenureYears * 12;

  if (p === 0 || n === 0) {
    return { emi: 0, totalInterest: 0, totalPayment: p };
  }

  if (r === 0) {
    return { emi: p / n, totalInterest: 0, totalPayment: p };
  }

  const emi = (p * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  const totalPayment = emi * n;
  const totalInterest = totalPayment - p;

  return { emi, totalInterest, totalPayment };
}
