import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { theme } from '@/theme';
import type { ParameterData } from '@/data/types';

// The Plotly wrapper at @/components/charts/Plot uses next/dynamic with
// ssr: false, which never resolves under jsdom. Mock the wrapper directly so
// the component's render output is observable in tests.
vi.mock('@/components/charts/Plot', () => ({
  default: ({ data, layout }: { data: { z: unknown; text: unknown }[]; layout: { title?: { text?: string } } }) => (
    <div
      data-testid="plotly-heatmap"
      data-traces={data.length}
      data-title={layout?.title?.text}
      data-z={JSON.stringify(data[0].z)}
      data-text={JSON.stringify(data[0].text)}
    />
  ),
}));

import { ChangeHeatmap } from '@/components/ChangeHeatmap';

const mockParameters: Record<string, ParameterData> = {
  individual_income_tax: {
    label: 'Individual income tax revenue',
    unit: 'currency-USD',
    category: 'revenue',
    old: { '2025': 2520000000000, '2026': 2789000000000 },
    new: { '2025': 2621342000000, '2026': 2968420000000 },
    pct_change: { '2025': 4.02, '2026': 6.43 },
  },
  social_security: {
    label: 'Social Security spending',
    unit: 'currency-USD',
    category: 'spending',
    old: { '2025': 1500000000000, '2026': 1600000000000 },
    new: { '2025': 1520000000000, '2026': 1630000000000 },
    pct_change: { '2025': 1.33, '2026': 1.88 },
  },
};

function renderWithMantine(ui: React.ReactElement) {
  return render(<MantineProvider theme={theme}>{ui}</MantineProvider>);
}

describe('ChangeHeatmap', () => {
  it('renders without crashing with all categories', () => {
    renderWithMantine(
      <ChangeHeatmap parameters={mockParameters} category="all" />,
    );
    expect(screen.getByTestId('plotly-heatmap')).toBeInTheDocument();
  });

  it('passes one trace for heatmap', () => {
    renderWithMantine(
      <ChangeHeatmap parameters={mockParameters} category="all" />,
    );
    const chart = screen.getByTestId('plotly-heatmap');
    expect(chart.getAttribute('data-traces')).toBe('1');
  });

  it('filters by category', () => {
    renderWithMantine(
      <ChangeHeatmap parameters={mockParameters} category="spending" />,
    );
    expect(screen.getByTestId('plotly-heatmap')).toBeInTheDocument();
  });

  it('leaves a year without both baselines empty rather than zero', () => {
    const parameters = {
      ...mockParameters,
      snap: {
        label: 'SNAP outlays',
        unit: 'currency-USD',
        category: 'spending' as const,
        old: { '2024': 106753000000, '2025': 109635000000 },
        new: { '2025': 106330000000, '2026': 100053000000 },
        pct_change: { '2025': -3.0146 },
      },
    };
    renderWithMantine(<ChangeHeatmap parameters={parameters} category="spending" />);
    const chart = screen.getByTestId('plotly-heatmap');
    expect(JSON.parse(chart.getAttribute('data-z')!)).toEqual([[1.33, 1.88], [-3.0146, null]]);
    const text: string[][] = JSON.parse(chart.getAttribute('data-text')!);
    expect(text[1][0]).toContain('Revision: -3.0%');
    expect(text[1][1]).toContain('Revision: N/A');
  });

  it('returns null when no parameters match category', () => {
    renderWithMantine(
      <ChangeHeatmap parameters={mockParameters} category="cpi" />,
    );
    expect(screen.queryByTestId('plotly-heatmap')).toBeNull();
  });
});
