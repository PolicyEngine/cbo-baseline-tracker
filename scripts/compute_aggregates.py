"""
Build aggregate_impacts.json from CBO's own budget totals.

The totals are CBO's published projections of all federal revenue, all federal
outlays and the resulting balance, by fiscal year, for the January 2025 and
February 2026 baselines. They can't be added up from cbo_comparison.json, which
holds only some taxes and some programs.
"""

import json
from pathlib import Path

from cbo_data import read_series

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

# The first year of the January 2025 projections.
FIRST_YEAR = 2025


def read_dollars(dataset: str, variable: str) -> dict[str, int]:
    """Return {year_str: dollars}; CBO's files are in billions."""
    return {
        year: round(value * 1e9)
        for year, value in read_series(dataset, variable).items()
        if int(year) >= FIRST_YEAR
    }


def main():
    metadata = json.loads(INPUT_PATH.read_text())["metadata"]

    metrics = {}
    for key, (variable, label, description) in METRICS.items():
        old = read_dollars(OLD_DATASET, variable)
        new = read_dollars(NEW_DATASET, variable)
        shared = [year for year in old if year in new]
        metrics[key] = {
            "label": label,
            "description": description,
            "old": old,
            "new": new,
            "pct_change": {
                year: round((new[year] - old[year]) / abs(old[year]) * 100, 2)
                for year in shared
            },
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
