import { describe, it, expect } from 'vitest';
import aggregate from '../../public/data/aggregate_impacts.json';
import comparison from '../../public/data/cbo_comparison.json';

type Series = Record<string, number>;

const { total_revenue, total_spending, fiscal_balance } = aggregate.metrics;

describe('published budget totals', () => {
  it.each(['old', 'new'] as const)('balance is revenue minus spending in the %s baseline', (baseline) => {
    const revenue: Series = total_revenue[baseline];
    const spending: Series = total_spending[baseline];
    const balance: Series = fiscal_balance[baseline];
    expect(Object.keys(balance)).toEqual(Object.keys(revenue));
    for (const year of Object.keys(balance)) {
      // CBO's files are in billions to three decimals.
      expect(Math.abs(revenue[year] - spending[year] - balance[year])).toBeLessThanOrEqual(2e6);
    }
  });

  it("matches CBO's February 2026 totals for fiscal year 2026", () => {
    // The Budget and Economic Outlook: 2026 to 2036, in billions.
    expect(total_revenue.new['2026'] / 1e9).toBeCloseTo(5595.9, 1);
    expect(total_spending.new['2026'] / 1e9).toBeCloseTo(7448.6, 1);
    expect(fiscal_balance.new['2026'] / 1e9).toBeCloseTo(-1852.7, 1);
  });
});

describe('published benefit programs', () => {
  it("matches CBO's SNAP outlays in both baselines for fiscal year 2026", () => {
    const { snap } = comparison.parameters;
    expect(snap.old['2026'] / 1e9).toBeCloseTo(107.3, 1);
    expect(snap.new['2026'] / 1e9).toBeCloseTo(100.1, 1);
  });
});

describe('published CPI projections', () => {
  const growth = (series: Series, year: number) => (series[year] / series[year - 1] - 1) * 100;

  it("implies CBO's inflation rates for 2026", () => {
    const { cpi_u, c_cpi_u } = comparison.parameters;
    // CBO's calendar-year averages: 2.9% and 2.6% in February 2026, 2.4% and 2.1% in January 2025.
    expect(growth(cpi_u.new, 2026)).toBeCloseTo(2.92, 1);
    expect(growth(c_cpi_u.new, 2026)).toBeCloseTo(2.57, 1);
    expect(growth(cpi_u.old, 2026)).toBeCloseTo(2.44, 1);
    expect(growth(c_cpi_u.old, 2026)).toBeCloseTo(2.12, 1);
  });

  it('shows CPI as an index, not dollars', () => {
    for (const param of Object.values(comparison.parameters)) {
      if (param.category === 'cpi') expect(param.unit).toBe('index');
    }
  });
});
