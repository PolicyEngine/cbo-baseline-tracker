"""Read series from CBO's Open Data Repository at a pinned commit."""

import csv
import io
import urllib.request

# https://github.com/US-CBO/cbo-data
CBO_DATA_COMMIT = "c22d416f24055a05cbdf0b49dde4b99f66be66e2"
BASE_URL = f"https://raw.githubusercontent.com/US-CBO/cbo-data/{CBO_DATA_COMMIT}/data"


def read_rows(dataset: str, variable: str) -> list[dict[str, str]]:
    """Return the rows with a value for one variable of a long-format dataset.

    *dataset* is a path under ``data/`` without its extension, such as
    ``budget/ten_year_budget/annual_fy_2026-02``.
    """
    with urllib.request.urlopen(f"{BASE_URL}/{dataset}.csv", timeout=60) as response:
        reader = csv.DictReader(io.TextIOWrapper(response, encoding="utf-8"))
        rows = [row for row in reader if row["variable"] == variable and row["value"]]
    if not rows:
        raise ValueError(f"{dataset} has no values for {variable}")
    return rows


def read_series(dataset: str, variable: str) -> dict[str, float]:
    """Return {year_str: value} for one variable."""
    rows = read_rows(dataset, variable)
    return dict(sorted((row["date"][-4:], float(row["value"])) for row in rows))


def last_actual_year(dataset: str, variable: str) -> str:
    """Return the last year that CBO marks as actual rather than projected."""
    rows = read_rows(dataset, variable)
    return max(row["date"][-4:] for row in rows if row["estimate_type"] == "actual")


def pct_change(old: dict[str, float], new: dict[str, float]) -> dict[str, float]:
    """Return the percentage revision in each shared year, unrounded.

    The page rounds it once, for display. A year whose old value is zero has no
    percentage.
    """
    return {
        year: (new[year] - old[year]) / abs(old[year]) * 100
        for year in sorted(set(old) & set(new))
        if old[year] != 0
    }
