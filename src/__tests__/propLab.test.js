import { describe, it, expect } from 'vitest';

describe('Prop Lab challenge evaluation', () => {
  // Profit target
  it('should detect when profit target is reached', () => {
    const startingCapital = 10000;
    const currentEquity = 12500;
    const profitTarget = 2000;
    const profitAchieved = currentEquity - startingCapital;
    const targetReached = profitAchieved >= profitTarget;
    expect(targetReached).toBe(true);
  });

  // Daily loss limit
  it('should detect daily loss limit violation', () => {
    const dailyStartEquity = 10000;
    const currentEquity = 9400;
    const maxDailyLoss = 500;
    const dailyLoss = dailyStartEquity - currentEquity;
    const violation = dailyLoss > maxDailyLoss;
    expect(violation).toBe(true);
  });

  // Overall drawdown
  it('should detect overall drawdown violation', () => {
    const peakEquity = 11000;
    const currentEquity = 9800;
    const maxTotalDrawdown = 1000;
    const drawdown = peakEquity - currentEquity;
    const violation = drawdown > maxTotalDrawdown;
    expect(violation).toBe(true);
  });

  // Challenge violations tracking
  it('should track challenge violations', () => {
    const violations = [];
    violations.push({ type: 'daily_loss_limit', timestamp: new Date().toISOString() });
    expect(violations.length).toBe(1);
  });
});
