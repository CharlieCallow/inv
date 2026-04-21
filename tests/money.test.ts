import { describe, expect, it } from "vitest";
import {
  add,
  computeInvoiceTotals,
  computeLineItem,
  deriveInvoiceStatus,
  formatMoney,
  mul,
  round2,
  sum,
} from "../lib/money";

describe("money primitives", () => {
  it("adds without FP drift (0.1 + 0.2 === 0.3)", () => {
    expect(add("0.1", "0.2").toString()).toBe("0.3");
  });

  it("multiplies with decimal precision", () => {
    expect(mul("1.1", "1.1").toString()).toBe("1.21");
  });

  it("rounds half-even (banker's rounding)", () => {
    expect(round2("2.345").toFixed(2)).toBe("2.34"); // rounds to even
    expect(round2("2.355").toFixed(2)).toBe("2.36");
    expect(round2("2.5").toFixed(2)).toBe("2.50");
  });

  it("sums an empty list to 0", () => {
    expect(sum([]).toString()).toBe("0");
  });

  it("sums mixed inputs", () => {
    expect(sum(["1.10", "2.20", 3.3]).toString()).toBe("6.6");
  });
});

describe("computeLineItem", () => {
  it("computes subtotal, tax, total for a standard line", () => {
    const result = computeLineItem({ quantity: "10", unitAmount: "99.99", taxRate: "0.08" });
    expect(result.subtotal.toFixed(2)).toBe("999.90");
    expect(result.tax.toFixed(2)).toBe("79.99"); // 999.9 * 0.08 = 79.992 -> 79.99
    expect(result.total.toFixed(2)).toBe("1079.89");
  });

  it("zero tax rate yields zero tax", () => {
    const result = computeLineItem({ quantity: "3", unitAmount: "50", taxRate: "0" });
    expect(result.subtotal.toString()).toBe("150");
    expect(result.tax.toString()).toBe("0");
    expect(result.total.toString()).toBe("150");
  });

  it("handles fractional quantities and prices", () => {
    const result = computeLineItem({
      quantity: "0.5",
      unitAmount: "1234.5678",
      taxRate: "0.075",
    });
    // 0.5 * 1234.5678 = 617.2839 -> round2 617.28
    expect(result.subtotal.toFixed(2)).toBe("617.28");
    // 617.2839 * 0.075 = 46.296... -> 46.30
    expect(result.tax.toFixed(2)).toBe("46.30");
    expect(result.total.toFixed(2)).toBe("663.58");
  });
});

describe("computeInvoiceTotals", () => {
  it("aggregates multiple lines and subtotal+tax === total", () => {
    const { subtotal, tax, total } = computeInvoiceTotals([
      { quantity: "2", unitAmount: "100", taxRate: "0.1" },
      { quantity: "1", unitAmount: "50", taxRate: "0.1" },
      { quantity: "3", unitAmount: "33.33", taxRate: "0" },
    ]);
    expect(subtotal.toFixed(2)).toBe("349.99"); // 200 + 50 + 99.99
    expect(tax.toFixed(2)).toBe("25.00"); // 20 + 5 + 0
    expect(total.toFixed(2)).toBe("374.99");
  });

  it("empty invoice totals to zero", () => {
    const { subtotal, tax, total } = computeInvoiceTotals([]);
    expect(subtotal.toString()).toBe("0");
    expect(tax.toString()).toBe("0");
    expect(total.toString()).toBe("0");
  });
});

describe("deriveInvoiceStatus", () => {
  const base = {
    total: "1000",
    paid: "0",
    dueDate: new Date("2030-01-01"),
    now: new Date("2025-01-01"),
  } as const;

  it("draft stays draft", () => {
    expect(deriveInvoiceStatus({ currentStatus: "draft", ...base })).toBe("draft");
  });

  it("void stays void", () => {
    expect(deriveInvoiceStatus({ currentStatus: "void", ...base })).toBe("void");
  });

  it("fully paid flips to paid", () => {
    expect(
      deriveInvoiceStatus({ currentStatus: "issued", ...base, paid: "1000" }),
    ).toBe("paid");
  });

  it("overpaid still counts as paid", () => {
    expect(
      deriveInvoiceStatus({ currentStatus: "issued", ...base, paid: "1500" }),
    ).toBe("paid");
  });

  it("partial payment is partially_paid", () => {
    expect(
      deriveInvoiceStatus({ currentStatus: "issued", ...base, paid: "500" }),
    ).toBe("partially_paid");
  });

  it("no payment past due date is overdue", () => {
    expect(
      deriveInvoiceStatus({
        currentStatus: "issued",
        ...base,
        dueDate: new Date("2020-01-01"),
      }),
    ).toBe("overdue");
  });

  it("unpaid before due date is issued", () => {
    expect(deriveInvoiceStatus({ currentStatus: "issued", ...base })).toBe("issued");
  });
});

describe("formatMoney", () => {
  it("formats USD with 2 decimals", () => {
    expect(formatMoney("1234.5", "USD", "en-US")).toBe("$1,234.50");
  });

  it("formats EUR", () => {
    const formatted = formatMoney("1234.5", "EUR", "en-US");
    expect(formatted).toContain("1,234.50");
  });
});
