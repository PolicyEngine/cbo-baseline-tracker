export function formatCurrency(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';

  if (abs >= 1e12) {
    return `${sign}$${(abs / 1e12).toFixed(2)} T`;
  }
  if (abs >= 1e9) {
    return `${sign}$${(abs / 1e9).toFixed(2)} B`;
  }
  if (abs >= 1e6) {
    return `${sign}$${(abs / 1e6).toFixed(2)} M`;
  }
  return `${sign}$${abs.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
}

export function formatPercent(value: number, decimals = 1): string {
  const text = value.toFixed(decimals);
  // A small negative rounds to "-0.0"; show it as zero.
  return `${Number(text) === 0 ? text.replace('-', '') : text}%`;
}

/** A percentage revision between baselines, with a plus sign when it's up. */
export function formatRevision(value: number): string {
  const text = formatPercent(value);
  return parseFloat(text) > 0 ? `+${text}` : text;
}

export function formatNumber(value: number): string {
  return value.toLocaleString('en-US');
}

export function formatCpiValue(value: number): string {
  return value.toFixed(1);
}
