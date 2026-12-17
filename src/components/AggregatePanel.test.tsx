import { render, screen, waitFor, within } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AggregatePanel } from './AggregatePanel';

const MOCK_DATA = {
  metadata: {
    old_baseline: 'January 2025',
    new_baseline: 'February 2026',
    source_url: 'https://www.cbo.gov/publication/61882',
    generated_at: '2026-02-13T00:00:00Z',
  },
  years: ['2025', '2026', '2027', '2028'],
  metrics: {
    total_revenue: {
      label: 'Total federal revenue',
      description: 'All revenue, including corporate and other taxes',
      old: { '2025': 5162893000000, '2026': 5580340000000, '2027': 5934837000000 },
      new: { '2025': 5234616000000, '2026': 5595916000000, '2027': 5885198000000, '2028': 6071468000000 },
      pct_change: { '2025': 1.39, '2026': 0.28, '2027': -0.84 },
      diff: { '2025': 71723000000, '2026': 15576000000, '2027': -49639000000 },
    },
    total_spending: {
      label: 'Total federal spending',
      description: 'All outlays: mandatory, discretionary and net interest',
      old: { '2025': 7028144000000, '2026': 7293598000000, '2027': 7621779000000 },
      new: { '2025': 7009986000000, '2026': 7448619000000, '2027': 7772401000000, '2028': 8100000000000 },
      pct_change: { '2025': -0.26, '2026': 2.13, '2027': 1.98 },
      diff: { '2025': -18158000000, '2026': 155021000000, '2027': 150622000000 },
    },
    fiscal_balance: {
      label: 'Federal budget balance',
      description: 'Revenue minus spending; a negative balance is a deficit',
      old: { '2025': -1865251000000, '2026': -1713258000000, '2027': -1686942000000 },
      new: { '2025': -1775370000000, '2026': -1852703000000, '2027': -1887203000000, '2028': -2028532000000 },
      pct_change: { '2025': 4.82, '2026': -8.14, '2027': -11.87 },
      diff: { '2025': 89881000000, '2026': -139445000000, '2027': -200261000000 },
    },
  },
};

function renderWithMantine(ui: React.ReactElement) {
  return render(<MantineProvider>{ui}</MantineProvider>);
}

beforeEach(() => {
  vi.restoreAllMocks();
});

describe('AggregatePanel', () => {
  it('renders loading state initially', () => {
    // Mock fetch that never resolves
    vi.spyOn(globalThis, 'fetch').mockReturnValue(new Promise(() => {}));
    const { container } = renderWithMantine(<AggregatePanel />);
    // Mantine Loader renders a span with the mantine-Loader-root class
    expect(container.querySelector('.mantine-Loader-root')).toBeInTheDocument();
  });

  it('renders error state on fetch failure', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 500,
      statusText: 'Server Error',
    } as Response);

    renderWithMantine(<AggregatePanel />);

    await waitFor(() => {
      expect(screen.getByText(/Error loading aggregate data/)).toBeInTheDocument();
    });
  });

  it('renders metric cards with data', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(MOCK_DATA),
    } as Response);

    renderWithMantine(<AggregatePanel />);

    await waitFor(() => {
      expect(screen.getByTestId('aggregate-panel')).toBeInTheDocument();
    });

    // Check that all three metric cards are rendered
    const cards = screen.getAllByTestId('metric-card');
    expect(cards).toHaveLength(3);

    // Check metric labels are present
    expect(screen.getByText('Total federal revenue')).toBeInTheDocument();
    expect(screen.getByText('Total federal spending')).toBeInTheDocument();
    expect(screen.getByText('Federal budget balance')).toBeInTheDocument();
  });

  it('renders the section title', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(MOCK_DATA),
    } as Response);

    renderWithMantine(<AggregatePanel />);

    await waitFor(() => {
      expect(screen.getByText('Aggregate fiscal impact')).toBeInTheDocument();
    });
  });

  it('shows baseline comparison description', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(MOCK_DATA),
    } as Response);

    renderWithMantine(<AggregatePanel />);

    await waitFor(() => {
      expect(
        screen.getByText(/^Comparing CBO's January 2025 and February 2026 baselines\. These are CBO's totals/),
      ).toBeInTheDocument();
    });
  });

  it('displays the latest overlapping year in metric cards', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(MOCK_DATA),
    } as Response);

    renderWithMantine(<AggregatePanel />);

    await waitFor(() => {
      // Only the new baseline reaches 2028, so the latest year in both is 2027.
      const yearTexts = screen.getAllByText('in fiscal year 2027');
      expect(yearTexts.length).toBe(3);
    });
  });

  it('shows a deeper deficit as a negative, downward revision', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(MOCK_DATA),
    } as Response);

    renderWithMantine(<AggregatePanel />);

    const [revenue, spending, balance] = await screen.findAllByTestId('metric-card');
    expect(within(balance).getByText('-$1.69 T')).toBeInTheDocument();
    expect(within(balance).getByText('-$1.89 T')).toBeInTheDocument();
    expect(within(balance).getByText('-11.9%')).toBeInTheDocument();
    expect(within(balance).getByText('(-$200.26 B)')).toBeInTheDocument();
    expect(balance.querySelector('.tabler-icon-trending-down')).toBeInTheDocument();
    expect(within(revenue).getByText('-0.8%')).toBeInTheDocument();
    expect(within(spending).getByText('+2.0%')).toBeInTheDocument();
    expect(within(spending).getByText('(+$150.62 B)')).toBeInTheDocument();
    expect(spending.querySelector('.tabler-icon-trending-up')).toBeInTheDocument();

    // A deeper deficit is red and higher spending is green, by direction alone.
    const badgeStyle = (card: HTMLElement) => card.querySelector('.mantine-Badge-root')?.getAttribute('style');
    expect(badgeStyle(balance)).toContain('--mantine-color-red-');
    expect(badgeStyle(spending)).toContain('--mantine-color-green-');
  });

  it('renders null when data is null after loading', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(null),
    } as Response);

    const { container } = renderWithMantine(<AggregatePanel />);

    // The panel is absent while loading too, so wait for the loader to go.
    await waitFor(() => {
      expect(container.querySelector('.mantine-Loader-root')).not.toBeInTheDocument();
    });
    expect(container.querySelector('[data-testid="aggregate-panel"]')).not.toBeInTheDocument();
  });
});
