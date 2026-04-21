import { add, mul, round2, sub, type MoneyInput } from "./money";

// Gross = qty * price.
// Net for buys = gross + commission + fees + tax (cost to client).
// Net for sells = gross - commission - fees - tax (proceeds to client).
// This mirrors typical brokerage confirmations.
export function computeTradeAmounts(input: {
  side: "buy" | "sell";
  quantity: MoneyInput;
  price: MoneyInput;
  commission: MoneyInput;
  fees: MoneyInput;
  tax: MoneyInput;
}): { grossAmount: string; netAmount: string } {
  const gross = round2(mul(input.quantity, input.price));
  const costs = add(add(input.commission, input.fees), input.tax);
  const net = input.side === "buy" ? add(gross, costs) : sub(gross, costs);
  return { grossAmount: gross.toFixed(2), netAmount: round2(net).toFixed(2) };
}
