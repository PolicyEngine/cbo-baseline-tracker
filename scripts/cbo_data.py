"""Read series from CBO's Open Data Repository at a pinned commit."""

import csv
import io
import urllib.request

# https://github.com/US-CBO/cbo-data
CBO_DATA_COMMIT = "c22d416f24055a05cbdf0b49dde4b99f66be66e2"
BASE_URL = f"https://raw.githubusercontent.com/US-CBO/cbo-data/{CBO_DATA_COMMIT}/data"


def read_series(dataset: str, variable: str) -> dict[str, float]:
    """Return {year_str: value} for one variable of a long-format dataset.

    *dataset* is a path under ``data/`` without its extension, such as
    ``budget/ten_year_budget/annual_fy_2026-02``.
    """
    with urllib.request.urlopen(f"{BASE_URL}/{dataset}.csv", timeout=60) as response:
        rows = csv.DictReader(io.TextIOWrapper(response, encoding="utf-8"))
        series = {
            row["date"][-4:]: float(row["value"])
            for row in rows
            if row["variable"] == variable and row["value"]
        }
    if not series:
        raise ValueError(f"{dataset} has no values for {variable}")
    return dict(sorted(series.items()))
