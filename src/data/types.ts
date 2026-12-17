export interface ParameterData {
  label: string;
  /** What the figures measure, when the label can't say it all. */
  note?: string;
  unit: string;
  category: 'revenue' | 'spending' | 'income' | 'cpi';
  old: Record<string, number>;
  new: Record<string, number>;
  pct_change: Record<string, number>;
}

export interface CBOComparison {
  metadata: {
    old_baseline: string;
    new_baseline: string;
    source_url: string;
    generated_at: string;
  };
  parameters: Record<string, ParameterData>;
}

export type Category = 'all' | 'revenue' | 'spending' | 'income' | 'cpi';

// Aggregate fiscal impact types
export interface AggregateMetric {
  label: string;
  description: string;
  old: Record<string, number>;
  new: Record<string, number>;
  pct_change: Record<string, number>;
  diff: Record<string, number>;
}

export interface AggregateImpacts {
  metadata: {
    old_baseline: string;
    new_baseline: string;
    source_url: string;
    generated_at: string;
  };
  years: string[];
  metrics: {
    total_revenue: AggregateMetric;
    total_spending: AggregateMetric;
    fiscal_balance: AggregateMetric;
  };
}
