import { describe, expect, it } from "vitest";
import { computeTradeAmounts } from "../lib/trades";

describe("computeTradeAmounts", () => {
  it("buy: net includes costs added", () => {
    const r = computeTradeAmounts({
      side: "buy",
      quantity: "100",
      price: "50",
      commission: "10",
      fees: "2",
      tax: "1",
    });
    expect(r.grossAmount).toBe("5000.00");
    expect(r.netAmount).toBe("5013.00");
  });

  it("sell: net has costs subtracted", () => {
    const r = computeTradeAmounts({
      side: "sell",
      quantity: "100",
      price: "50",
      commission: "10",
      fees: "2",
      tax: "1",
    });
    expect(r.grossAmount).toBe("5000.00");
    expect(r.netAmount).toBe("4987.00");
  });

  it("fractional quantity rounds cleanly", () => {
    const r = computeTradeAmounts({
      side: "buy",
      quantity: "0.3333",
      price: "100",
      commission: "0",
      fees: "0",
      tax: "0",
    });
    expect(r.grossAmount).toBe("33.33");
    expect(r.netAmount).toBe("33.33");
  });
});
