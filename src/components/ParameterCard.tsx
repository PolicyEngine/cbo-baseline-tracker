'use client';

import React from 'react';
import { Card, Text, Badge, Group, Stack } from '@mantine/core';
import type { ParameterData } from '@/data/types';
import { formatCurrency, formatRevision, formatCpiValue } from '@/utils/formatters';
import { colors } from '@/designTokens';

interface ParameterCardProps {
  param: ParameterData;
  paramKey: string;
  onClick: () => void;
}

const categoryColors: Record<string, string> = {
  revenue: 'blue',
  spending: 'red',
  income: 'green',
  cpi: 'orange',
};

function formatValue(value: number, unit: string, category: string): string {
  if (category === 'cpi') {
    return formatCpiValue(value);
  }
  if (unit === 'currency-USD') {
    return formatCurrency(value);
  }
  return formatCpiValue(value);
}

type Series = Record<string, number>;

function Sparkline({ oldSeries, newSeries }: { oldSeries: Series; newSeries: Series }) {
  const allValues = [...Object.values(oldSeries), ...Object.values(newSeries)];
  if (allValues.length === 0) return null;
  // Both lines share one year axis, because the baselines cover different years.
  const years = [...Object.keys(oldSeries), ...Object.keys(newSeries)].map(Number);
  const firstYear = Math.min(...years);
  const yearRange = Math.max(...years) - firstYear;
  const min = Math.min(...allValues);
  const max = Math.max(...allValues);
  const range = max - min || 1;

  const width = 200;
  const height = 36;
  const padY = 3;

  function toPoints(series: Series): string {
    return Object.keys(series)
      .sort()
      .map((year) => {
        const v = series[year];
        const x = yearRange > 0 ? ((Number(year) - firstYear) / yearRange) * width : width / 2;
        const y = height - padY - ((v - min) / range) * (height - 2 * padY);
        return `${x},${y}`;
      })
      .join(' ');
  }

  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
      <polyline
        points={toPoints(oldSeries)}
        fill="none"
        stroke={colors.gray[400]}
        strokeWidth="1.5"
        strokeDasharray="4 2"
      />
      <polyline
        points={toPoints(newSeries)}
        fill="none"
        stroke={colors.primary[500]}
        strokeWidth="2"
      />
    </svg>
  );
}

export function ParameterCard({ param, paramKey: _paramKey, onClick }: ParameterCardProps) {
  const newYears = Object.keys(param.new).sort();

  // Find the latest year that exists in both old and new for comparison
  const overlapYears = newYears.filter((y) => param.old[y] !== undefined).sort();
  const comparisonYear = overlapYears.length > 0 ? overlapYears[overlapYears.length - 1] : null;

  const newLatest = param.new[newYears[newYears.length - 1]];
  const oldComparison = comparisonYear ? param.old[comparisonYear] : undefined;
  const newComparison = comparisonYear ? param.new[comparisonYear] : undefined;
  const pctComparison = comparisonYear ? param.pct_change[comparisonYear] : undefined;

  const hasComparison = oldComparison !== undefined && newComparison !== undefined && pctComparison !== undefined;
  const isPositiveChange = pctComparison !== undefined && pctComparison >= 0;
  const changeColor = isPositiveChange ? 'green' : 'red';

  return (
    <Card
      component="article"
      withBorder
      padding="md"
      onClick={onClick}
      style={{ cursor: 'pointer' }}
      data-testid="parameter-card"
      role="button"
      tabIndex={0}
      aria-label={`View details for ${param.label}`}
      onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } }}
    >
      <Stack gap="xs">
        <Group justify="space-between" align="flex-start">
          <Text fw={600} size="sm" lineClamp={2} style={{ flex: 1 }}>
            {param.label}
          </Text>
          <Badge size="xs" variant="light" color={categoryColors[param.category]}>
            {param.category}
          </Badge>
        </Group>

        <Group gap="xs" align="center" wrap="nowrap">
          {hasComparison ? (
            <>
              <Text size="xs" c="dimmed" style={{ whiteSpace: 'nowrap' }}>
                {formatValue(oldComparison!, param.unit, param.category)}
              </Text>
              <Text size="xs" c="dimmed">&rarr;</Text>
              <Text size="sm" fw={500} style={{ whiteSpace: 'nowrap' }}>
                {formatValue(newComparison!, param.unit, param.category)}
              </Text>
              <Badge size="xs" variant="light" color={changeColor}>
                {formatRevision(pctComparison!)}
              </Badge>
            </>
          ) : (
            <Text size="sm" fw={500}>
              {formatValue(newLatest, param.unit, param.category)}
            </Text>
          )}
        </Group>

        {comparisonYear && (
          <Text size="xs" c="dimmed">in {comparisonYear}</Text>
        )}

        <Sparkline oldSeries={param.old} newSeries={param.new} />

        {param.note && (
          <Text size="xs" c="dimmed">{param.note}</Text>
        )}
      </Stack>
    </Card>
  );
}
