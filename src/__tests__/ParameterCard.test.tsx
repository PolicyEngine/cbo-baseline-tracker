import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MantineProvider } from '@mantine/core';
import { theme } from '@/theme';
import { ParameterCard } from '@/components/ParameterCard';
import type { ParameterData } from '@/data/types';

const mockParam: ParameterData = {
  label: 'Individual income tax revenue',
  unit: 'currency-USD',
  category: 'revenue',
  old: { '2025': 2520000000000, '2026': 2789000000000 },
  new: { '2025': 2621342000000, '2026': 2968420000000 },
  pct_change: { '2025': 4.02, '2026': 6.43 },
};

function renderWithMantine(ui: React.ReactElement) {
  return render(<MantineProvider theme={theme}>{ui}</MantineProvider>);
}

describe('ParameterCard', () => {
  it('renders the parameter label', () => {
    renderWithMantine(
      <ParameterCard param={mockParam} paramKey="individual_income_tax" onClick={() => {}} />,
    );
    expect(screen.getByText('Individual income tax revenue')).toBeInTheDocument();
  });

  it('shows formatted currency values', () => {
    renderWithMantine(
      <ParameterCard param={mockParam} paramKey="individual_income_tax" onClick={() => {}} />,
    );
    // Latest year (2026): old=$2.79T, new=$2.97T
    expect(screen.getByText('$2.79 T')).toBeInTheDocument();
    expect(screen.getByText('$2.97 T')).toBeInTheDocument();
  });

  it('shows percentage change', () => {
    renderWithMantine(
      <ParameterCard param={mockParam} paramKey="individual_income_tax" onClick={() => {}} />,
    );
    expect(screen.getByText('+6.4%')).toBeInTheDocument();
  });

  it('draws both baselines on one year axis', () => {
    const param: ParameterData = {
      ...mockParam,
      old: { '2024': 40, '2025': 43, '2026': 47 },
      new: { '2025': 42, '2026': 45, '2027': 46, '2028': 48 },
      pct_change: { '2025': -2.33, '2026': -4.26 },
    };
    const { container } = renderWithMantine(
      <ParameterCard param={param} paramKey="unemployment" onClick={() => {}} />,
    );
    const xs = Array.from(container.querySelectorAll('polyline')).map((line) =>
      line.getAttribute('points')!.split(' ').map((point) => Number(point.split(',')[0])),
    );
    // 2024 to 2028 fill the 200-unit width, so a year sits at the same place in both lines.
    expect(xs).toEqual([[0, 50, 100], [50, 100, 150, 200]]);
  });

  it('shows the note when there is one', () => {
    renderWithMantine(
      <ParameterCard param={{ ...mockParam, note: 'Fiscal years' }} paramKey="ssi" onClick={() => {}} />,
    );
    expect(screen.getByText('Fiscal years')).toBeInTheDocument();
  });

  it('shows category badge', () => {
    renderWithMantine(
      <ParameterCard param={mockParam} paramKey="individual_income_tax" onClick={() => {}} />,
    );
    expect(screen.getByText('revenue')).toBeInTheDocument();
  });

  it('calls onClick when clicked', async () => {
    const handleClick = vi.fn();
    const user = userEvent.setup();
    renderWithMantine(
      <ParameterCard param={mockParam} paramKey="individual_income_tax" onClick={handleClick} />,
    );
    await user.click(screen.getByTestId('parameter-card'));
    expect(handleClick).toHaveBeenCalledOnce();
  });
});
