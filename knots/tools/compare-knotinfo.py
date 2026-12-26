"""Match independently enumerated projections using a separately installed oracle."""

import csv
import hashlib
from importlib.metadata import distribution
import json
from pathlib import Path
import sys


def compare(path):
    """Print the selected enumeration keys and digest of the reference observations."""
    package = distribution("database-knotinfo")
    if package.version != "2026.12.16":
        raise ValueError("Expected database-knotinfo 2026.12.16")
    reference = package.locate_file("database_knotinfo/csv_data/knotinfo_data_complete.csv")
    candidates = json.loads(Path(path).read_text(encoding="utf-8"))
    output = {}
    observations = []
    with reference.open(encoding="utf-8", newline="") as data:
        for row in csv.DictReader(data, delimiter="|"):
            name = row["name"]
            if name in ("Name", "0_1"):
                continue
            n = int(name.split("_")[0])
            if n > 8:
                break
            low, high, *coeffs = json.loads(row["jones_polynomial_vector"])
            if len(coeffs) != high - low + 1:
                raise ValueError(name)
            terms = [[low + i, c] for i, c in enumerate(coeffs) if c]
            signature = int(row["signature"])
            determinant = int(row["determinant"])
            hits = [
                r for r in candidates
                if len(r["key"]) == n and r["terms"] == terms
                and r["signature"] == signature and r["determinant"] == determinant
            ]
            if not hits:
                raise ValueError("Missing match for " + name)
            best = min(hits, key=lambda x: (
                x["over"].bit_count(), x["key"], x["sign"], x["over"]
            ))
            output[name] = [best["key"], best["sign"], best["over"]]
            observations.append([name, terms, signature, determinant])
    if len(output) != 35:
        raise ValueError("Expected 35 prime knots")
    print(json.dumps(output, indent=2))
    encoded = json.dumps(observations, separators=(",", ":")).encode()
    print(hashlib.sha256(encoded).hexdigest(), file=sys.stderr)


if __name__ == "__main__":
    compare(sys.argv[1])
