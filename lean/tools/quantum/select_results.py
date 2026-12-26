"""Review a local copy of the quantum-topology catalogue without running Lean."""

import argparse
import csv
import hashlib
import io
import json
from pathlib import Path
import re
import sys

PIN = '4934c65b02a1a91fbdcd7ddc4a69bfd1e335ccbf'
DIGESTS = {
    "claims-lean-contradicts": "e625d236a5e9c479f86e9e452c1a09ca3225afb75fdd0ccef9bfb18cfa2b900e",
    "definitions-under-review": "32304eb85a49feb2e8324a50cb41627212c4993d3eee1c483a13df6bec3e8229",
    "definitions": "cc75b52d878106d412dae2e14cbf85d657e3845fe63dbee6ded8902792dcc6d0",
    "files-beneath": "7e7de5782bfe20acfc895e24e039b7495d0ada47ee45b30b7d4369a0f4e93141",
    "known-faults": "9173a08ef7b819e725c5579e61e0bad5449cef43b19d2fe80eebc51ef67ce09e",
    "openly-stated-differences": "6fac1ee04013061ecbf7667d0abc1ae1d4e7e9fbe6f366a3480eab30e75467a6",
    "results": "366c380a566691e04b91704c9d18aefba98b611650eb8c59ac0435437bf558e9",
}

# Proposed test targets. IDs are stable only in the pinned catalogue.
TARGETS = {
    "braidWordEqual": [1, 2, 3, 7, 8, 14, 887],
    "garsideNormalForm": [5, 6, 12, 13],
    "braidClosure": [60, 61, 62, 801],
    "reducedBurau": [613, 614, 615, 616],
    "reidemeisterMove": [172, 173],
    "jonesPolynomial": [40, 185, 186, 188, 189, 479, 480, 481, 482, 484, 485, 486, 602, 603],
    "kauffmanBracket": [187, 600],
    "alexanderPolynomial": [353, 355, 356, 357, 1043],
    "khovanovHomology": [327, 328, 329, 330],
    "jonesWenzlProjector": [332, 335],
    "su2Fusion": [338],
    "verlindeCoefficients": [565, 566],
}


def read_tables(root):
    """Verify and parse the seven pinned CSV inputs."""
    tables = {}
    for name, digest in DIGESTS.items():
        folder = "audit" if name == "known-faults" else "pinnacles"
        data = (root / folder / (name + ".csv")).read_bytes()
        if hashlib.sha256(data).hexdigest() != digest:
            raise ValueError(f"{name} differs from {PIN}")
        tables[name] = list(csv.DictReader(io.StringIO(data.decode("utf8"), newline="")))
    return tables


def split_names(value):
    """Parse both separators used by upstream pinnacle lists."""
    return {s.strip() for s in re.split("[,;]", value) if s.strip()}


def classify(tables):
    """Conservatively propagate warnings through files, then their pinnacles."""
    names, files, pinnacles, ids = set(), set(), set(), set()
    for table in ("known-faults", "claims-lean-contradicts", "definitions-under-review",
                  "openly-stated-differences"):
        for row in tables[table]:
            names.update(row.get(k) for k in ("declaration", "disproof", "failing_definition")
                         if row.get(k))
            if row.get("file"):
                files.add(row["file"])
            if row.get("result"):
                ids.add(row["result"])
            pinnacles.update(split_names(row.get("pinnacles") or row.get("pinnacle", "")))
    for row in tables["definitions"]:
        if row["known_fault"] or row["definition"] in names:
            files.add(row["file"])
    for row in tables["files-beneath"]:
        if row["file"] in files:
            pinnacles.add(row["pinnacle"])

    for row in tables["results"]:
        reasons = []
        if row["status"] != "proved" or not row["proof_file"]:
            reasons.append("missing proof")
        if row["no"] in ids or row["lean_name"] in names:
            reasons.append("disputed declaration")
        if {row["statement_file"], row["proof_file"], row["check_file"]} & files:
            reasons.append("flagged file")
        if split_names(row["pinnacles"]) & pinnacles:
            reasons.append("flagged pinnacle or dependency")
        yield int(row["no"]), row, reasons


def select(tables, inspect=False):
    """Yield mapped candidates and require explicit inspection of flagged rows."""
    catalogue = {i: (row, reasons) for i, row, reasons in classify(tables)}
    for target, ids in TARGETS.items():
        for number in ids:
            row, reasons = catalogue[number]
            if reasons and not inspect:
                raise ValueError(f"Refusing result {number} ({', '.join(reasons)})")
            yield dict(number=number, target=target, declaration=row["lean_name"],
                       proofFile=row["proof_file"], flags=reasons)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("checkout", type=Path)
    parser.add_argument("--inspect", action="store_true", help="include flagged rows for review")
    args = parser.parse_args()
    rows = list(select(read_tables(args.checkout), args.inspect))
    print(json.dumps(dict(commit=PIN, metadataLicense="CC-BY-4.0", results=rows), indent=2))
    print(f"{len(rows)} candidates, {sum(bool(r['flags']) for r in rows)} flagged", file=sys.stderr)
