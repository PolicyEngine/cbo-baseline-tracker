"""
Build aggregate_impacts.json from CBO's own budget totals.

The totals are CBO's published projections of all federal revenue, all federal
outlays and the resulting balance, by fiscal year, for the January 2025 and
February 2026 baselines. They can't be added up from cbo_comparison.json, which
holds only some taxes and some programs.
"""

import json
from pathlib import Path

from cbo_data import pct_change, read_series

DATA_DIR = Path(__file__).resolve().parent.parent / "public" / "data"
INPUT_PATH = DATA_DIR / "cbo_comparison.json"
OUTPUT_PATH = DATA_DIR / "aggregate_impacts.json"

OLD_DATASET = "budget/ten_year_budget/annual_fy_2025-01"
NEW_DATASET = "budget/ten_year_budget/annual_fy_2026-02"

# key -> (CBO variable, label, description)
METRICS = {
    "total_revenue": (
        "proj_rev_total",
        "Total federal revenue",
        "All revenue, including corporate and other taxes",
    ),
    "total_spending": (
        "proj_outlays_total",
        "Total federal spending",
        "All outlays: mandatory, discretionary and net interest",
    ),
    "fiscal_balance": (
        "proj_deficit_total",
        "Federal budget balance",
        "Revenue minus spending; a negative balance is a deficit",
    ),
}

# The first year of the January 2025 projections, and the last of each baseline.
FIRST_YEAR = 2025
OLD_LAST_YEAR = 2035
NEW_LAST_YEAR = 2036


def read_dollars(dataset: str, variable: str, last_year: int) -> dict[str, int]:
    """Return {year_str: dollars}; CBO's files are in billions.

    Stop if any year of the baseline is missing, before anything is written.
    """
    dollars = {
        year: round(value * 1e9)
        for year, value in read_series(dataset, variable).items()
        if int(year) >= FIRST_YEAR
    }
    expected = [str(year) for year in range(FIRST_YEAR, last_year + 1)]
    if list(dollars) != expected:
        raise SystemExit(
            f"{dataset} has {variable} for {', '.join(dollars) or 'no year'}; "
            f"expected every year from {FIRST_YEAR} to {last_year}"
        )
    return dollars


def main():
    metadata = json.loads(INPUT_PATH.read_text())["metadata"]

    metrics = {}
    for key, (variable, label, description) in METRICS.items():
        old = read_dollars(OLD_DATASET, variable, OLD_LAST_YEAR)
        new = read_dollars(NEW_DATASET, variable, NEW_LAST_YEAR)
        shared = [year for year in old if year in new]
        metrics[key] = {
            "label": label,
            "description": description,
            "old": old,
            "new": new,
            "pct_change": pct_change(old, new),
            "diff": {year: new[year] - old[year] for year in shared},
        }

    years = sorted(
        {year for metric in metrics.values() for s in ("old", "new") for year in metric[s]}
    )
    output = {"metadata": metadata, "years": years, "metrics": metrics}
    OUTPUT_PATH.write_text(json.dumps(output, indent=2))

    print(f"Wrote {OUTPUT_PATH}  ({OUTPUT_PATH.stat().st_size:,} bytes)")
    for key, metric in metrics.items():
        print(f"  {key:16s} 2026: {metric['old']['2026']:,} -> {metric['new']['2026']:,}")


if __name__ == "__main__":
    main()
