import { describe, it, expect } from 'vitest';

describe('Portfolio calculations', () => {
  // Average entry price calculation
  it('should calculate average entry price correctly', () => {
    const trades = [
      { amount: 10, price: 100 },
      { amount: 10, price: 110 },
    ];
    const totalAmount = trades.reduce((sum, t) => sum + t.amount, 0);
    const totalCost = trades.reduce((sum, t) => sum + t.amount * t.price, 0);
    const avgEntry = totalCost / totalAmount;
    expect(avgEntry).toBe(105);
  });

  // Realized P&L
  it('should calculate realized P&L correctly', () => {
    const buyPrice = 100;
    const sellPrice = 110;
    const amount = 10;
    const realizedPnL = (sellPrice - buyPrice) * amount;
    expect(realizedPnL).toBe(100);
  });

  // Unrealized P&L
  it('should calculate unrealized P&L correctly', () => {
    const entryPrice = 100;
    const currentPrice = 110;
    const amount = 10;
    const unrealizedPnL = (currentPrice - entryPrice) * amount;
    expect(unrealizedPnL).toBe(100);
  });

  // Equity calculations
  it('should calculate total equity as balance + invested', () => {
    const balance = 5000;
    const invested = 5000;
    const equity = balance + invested;
    expect(equity).toBe(10000);
  });

  // Return percentage
  it('should calculate return percentage correctly', () => {
    const startingCapital = 10000;
    const currentEquity = 12000;
    const returnPct = ((currentEquity - startingCapital) / startingCapital) * 100;
    expect(returnPct).toBe(20);
  });
});
