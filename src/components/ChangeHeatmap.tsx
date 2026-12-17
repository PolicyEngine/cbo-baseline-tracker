'use client';

import Plot from '@/components/charts/Plot';
import type { Data, Layout } from 'plotly.js';
import type { ParameterData, Category } from '@/data/types';
import { formatCurrency, formatCpiValue, formatRevision } from '@/utils/formatters';
import { chartLayout, chartColors, colors } from '@/designTokens';

function formatValue(value: number | undefined, unit: string): string {
  if (value === undefined) return 'N/A';
  return unit === 'currency-USD' ? formatCurrency(value) : formatCpiValue(value);
}

interface ChangeHeatmapProps {
  parameters: Record<string, ParameterData>;
  category: Category;
}

export function ChangeHeatmap({ parameters, category }: ChangeHeatmapProps) {
  const filtered = Object.entries(parameters).filter(
    ([, param]) => category === 'all' || param.category === category,
  );

  if (filtered.length === 0) {
    return null;
  }

  // Only show projection years (2024+) to keep the heatmap focused
  const allYears = new Set<string>();
  for (const [, param] of filtered) {
    for (const year of Object.keys(param.pct_change)) {
      if (parseInt(year) >= 2024) {
        allYears.add(year);
      }
    }
  }
  const years = Array.from(allYears).sort();

  if (years.length === 0) {
    return null;
  }

  const labels = filtered.map(([, param]) => param.label);
  // A null cell stays empty, so the gray background marks a missing comparison.
  const z = filtered.map(([, param]) =>
    years.map((y) => param.pct_change[y] ?? null),
  );
  const hoverText = filtered.map(([, param]) =>
    years.map((y) => {
      const oldVal = param.old[y];
      const newVal = param.new[y];
      const chg = param.pct_change[y];
      return [
        `<b>${param.label}</b>`,
        `Year: ${y}`,
        `Prior: ${formatValue(oldVal, param.unit)}`,
        `New: ${formatValue(newVal, param.unit)}`,
        `Revision: ${chg !== undefined ? formatRevision(chg) : 'N/A'}`,
      ].join('<br>');
    }),
  );

  // Cap scale at 50% so outliers don't wash out the rest
  const rawMax = Math.max(...z.flat().map((v) => Math.abs(v ?? 0)), 0.1);
  const maxAbs = Math.min(rawMax, 50);

  const traces: Data[] = [
    {
      x: years,
      y: labels,
      z,
      type: 'heatmap' as const,
      colorscale: [
        [0, chartColors.negative],
        [0.5, '#FFFFFF'],
        [1, chartColors.positive],
      ],
      zmin: -maxAbs,
      zmax: maxAbs,
      text: hoverText as unknown as string[],
      hoverinfo: 'text' as const,
      colorbar: {
        title: { text: 'Revision' },
        ticksuffix: '%',
      },
    },
  ];

  const chartHeight = Math.max(400, filtered.length * 40 + 150);

  const layout: Partial<Layout> = {
    ...chartLayout,
    plot_bgcolor: colors.gray[300],
    title: { text: 'Percentage revision between baselines', font: chartLayout.font },
    xaxis: { title: { text: 'Year' }, dtick: 1, showgrid: false },
    yaxis: { automargin: true, showgrid: false },
    margin: { ...chartLayout.margin, l: 200 },
    height: chartHeight,
  };

  return (
    <Plot
      data={traces}
      layout={layout}
      config={{ responsive: true }}
      style={{ width: '100%', minHeight: chartHeight }}
    />
  );
}
