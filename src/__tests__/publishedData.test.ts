import { describe, it, expect } from 'vitest';
import aggregate from '../../public/data/aggregate_impacts.json';
import comparison from '../../public/data/cbo_comparison.json';
import type { CBOComparison } from '@/data/types';
import { formatRevision } from '@/utils/formatters';

type Series = Record<string, number>;

const { total_revenue, total_spending, fiscal_balance } = aggregate.metrics;
const parameters = comparison.parameters as CBOComparison['parameters'];

const years = (first: number, last: number) =>
  Array.from({ length: last - first + 1 }, (_, i) => String(first + i));

// Every year of each series: January 2025 runs to 2035, February 2026 to 2036.
const series = (firstOld: number, firstNew = firstOld) => ({
  old: years(firstOld, 2035),
  new: years(firstNew, 2036),
});

const EXPECTED_YEARS: Record<string, { old: string[]; new: string[] }> = {
  income_tax: series(2021),
  payroll_taxes: series(2017),
  social_security: series(1957),
  above_the_line_deductions: series(2019),
  employment_income: series(2019),
  irs_other_income: series(2019),
  net_capital_gain: series(2019),
  qualified_dividend_income: series(2019),
  self_employment_income: series(2019),
  taxable_interest_and_ordinary_dividends: series(2019),
  taxable_pension_income: series(2019),
  taxable_social_security: series(2019),
  snap: series(2024, 2025),
  ssi: series(2024, 2025),
  unemployment_compensation: series(2024, 2025),
  cpi_u: series(2022, 2023),
  c_cpi_u: series(2022, 2023),
  // policyengine-us has 2015, then every year from 2019.
  adjusted_gross_income: {
    old: ['2015', ...years(2019, 2035)],
    new: ['2015', ...years(2019, 2036)],
  },
};

/** Check each published revision against the two baselines it compares. */
function expectRevisions(pctChange: Series, old: Series, updated: Series) {
  const shared = Object.keys(old).filter((year) => year in updated);
  expect(shared.length).toBeGreaterThan(0);
  expect(Object.keys(pctChange).sort()).toEqual(shared.sort());
  for (const year of shared) {
    const expected = ((updated[year] - old[year]) / Math.abs(old[year])) * 100;
    expect(pctChange[year]).toBeCloseTo(expected, 8);
  }
}

describe('published budget totals', () => {
  it('lists every year in order, for the charts and the summary cards', () => {
    expect(aggregate.years).toEqual(years(2025, 2036));
    expect(Object.keys(aggregate.metrics)).toEqual(['total_revenue', 'total_spending', 'fiscal_balance']);
  });

  it.each(Object.entries(aggregate.metrics))('%s covers every year of both baselines', (_, metric) => {
    expect(Object.keys(metric.old)).toEqual(years(2025, 2035));
    expect(Object.keys(metric.new)).toEqual(years(2025, 2036));
    expectRevisions(metric.pct_change, metric.old, metric.new);
    const diff: Series = metric.diff;
    expect(Object.keys(diff)).toEqual(years(2025, 2035));
    for (const [year, value] of Object.entries(diff)) {
      expect(value).toBe((metric.new as Series)[year] - (metric.old as Series)[year]);
    }
  });

  it.each(['old', 'new'] as const)('balance is revenue minus spending in the %s baseline', (baseline) => {
    const revenue: Series = total_revenue[baseline];
    const spending: Series = total_spending[baseline];
    for (const [year, balance] of Object.entries(fiscal_balance[baseline] as Series)) {
      expect(balance).toBeLessThan(0);
      // CBO's files are in billions to three decimals.
      expect(Math.abs(revenue[year] - spending[year] - balance)).toBeLessThanOrEqual(2e6);
    }
  });

  it("matches CBO's February 2026 totals for fiscal year 2026", () => {
    // The Budget and Economic Outlook: 2026 to 2036, in billions.
    expect(total_revenue.new['2026'] / 1e9).toBeCloseTo(5595.9, 1);
    expect(total_spending.new['2026'] / 1e9).toBeCloseTo(7448.6, 1);
    expect(fiscal_balance.new['2026'] / 1e9).toBeCloseTo(-1852.7, 1);
  });
});

describe('published parameters', () => {
  it('has every parameter, in its category', () => {
    const keys = (category: string) =>
      Object.keys(parameters).filter((key) => parameters[key].category === category).sort();
    expect(keys('revenue')).toEqual(['income_tax', 'payroll_taxes']);
    expect(keys('spending')).toEqual(['snap', 'social_security', 'ssi', 'unemployment_compensation']);
    expect(keys('income')).toEqual([
      'above_the_line_deductions',
      'adjusted_gross_income',
      'employment_income',
      'irs_other_income',
      'net_capital_gain',
      'qualified_dividend_income',
      'self_employment_income',
      'taxable_interest_and_ordinary_dividends',
      'taxable_pension_income',
      'taxable_social_security',
    ]);
    expect(keys('cpi')).toEqual(['c_cpi_u', 'cpi_u']);
    expect(Object.keys(parameters)).toHaveLength(18);
  });

  it.each(Object.entries(parameters))('%s has every year, its unit and its revisions', (key, param) => {
    expect(param.unit).toBe(param.category === 'cpi' ? 'index' : 'currency-USD');
    expect(Object.keys(param.old)).toEqual(EXPECTED_YEARS[key].old);
    expect(Object.keys(param.new)).toEqual(EXPECTED_YEARS[key].new);
    expectRevisions(param.pct_change, param.old, param.new);
  });

  it.each(['snap', 'ssi', 'unemployment_compensation'])('%s says its years are fiscal', (key) => {
    expect(parameters[key].note).toMatch(/Fiscal years, adjusted for shifts in payment dates/);
  });

  it("matches CBO's SNAP outlays in both baselines for fiscal year 2026", () => {
    const { snap } = parameters;
    expect(snap.old['2026'] / 1e9).toBeCloseTo(107.3, 1);
    expect(snap.new['2026'] / 1e9).toBeCloseTo(100.1, 1);
  });

  it('rounds each revision once', () => {
    // 0.54894% and -0.35456%, which round the other way after a first rounding to two decimals.
    expect(formatRevision(parameters.cpi_u.pct_change['2025'])).toBe('+0.5%');
    const ssi = Object.values(parameters.ssi.pct_change).find((value) => Math.abs(value + 0.35456) < 1e-4);
    expect(formatRevision(ssi!)).toBe('-0.4%');
  });
});

describe('published CPI projections', () => {
  const growth = (series: Series, year: number) => (series[year] / series[year - 1] - 1) * 100;

  it("implies CBO's inflation rates for 2026", () => {
    const { cpi_u, c_cpi_u } = parameters;
    // CBO's calendar-year averages: 2.9% and 2.6% in February 2026, 2.4% and 2.1% in January 2025.
    expect(growth(cpi_u.new, 2026)).toBeCloseTo(2.92, 1);
    expect(growth(c_cpi_u.new, 2026)).toBeCloseTo(2.57, 1);
    expect(growth(cpi_u.old, 2026)).toBeCloseTo(2.44, 1);
    expect(growth(c_cpi_u.old, 2026)).toBeCloseTo(2.12, 1);
  });

  it.each(['cpi_u', 'c_cpi_u'])('%s says which years are actual', (key) => {
    expect(parameters[key].note).toBe(
      'Actual through 2023 in the January 2025 baseline and through 2024 in the February 2026 one; projected after that.',
    );
  });
});
