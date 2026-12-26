"""Time a bounded, manual source probe. Never load Lean code or execute Lake."""

import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile
import time

from select_results import PIN, read_tables, select

MATHLIB = "0df444a360eaa60ab8c11dca51a86af692955474"
LIBRARY = f"https://raw.githubusercontent.com/formal-math-library/quantum-topology/{PIN}/library"
PROOF = "Canon/TemperleyLieb/Fusion/Proofs.lean"
STATEMENT = "Canon/TemperleyLieb/Fusion/Statements.lean"
CHECK = "Check/R0338.lean"
# Commit-pinned paths and byte counts are independent of remote response data.
FILES = {
    "lean-toolchain": (25, "3aac669c7a910ec2389f4e4f921b605adf6ebf2d1e0c9b9cd0be4d33f3f5db71"),
    "lakefile.lean": (498, "942b0fc80cd90185811de431085c54386c045961dcab08dc29eb7b6636f5cec5"),
    "lake-manifest.json": (3152, "4a7ff0a9e6009c2b008108d68198b9b9f86a44ae86c1178f2235dd576e2e8eb0"),
    CHECK: (330, "c0db96adef3ccb1fead0687385ce24ed6d593bbf58602d11e66b793d3fe87be1"),
    STATEMENT: (4955, "a27d59617c8a18937fae2e89b9b31bc877efd0fd04c03b4531f53fb6b75a4a5e"),
    PROOF: (7531, "d764857d66a678b427deeab1ce423937e6fb89a2f818bba3546bd1362bef6b74"),
    "Mathlib.lean": (453608, "3bba06a6dcfac62c11b0b06ffe6bbc953a093a92df1a58473b0daa84bd7e07f8"),
}


def snapshot(directory):
    """Fetch the pinned source files and verify their sizes and digests before saving."""
    for path, (size, digest) in FILES.items():
        url = (f"https://raw.githubusercontent.com/leanprover-community/mathlib4/{MATHLIB}/{path}"
               if path == "Mathlib.lean" else f"{LIBRARY}/{path}")
        # No redirects, curl configuration, or remote-controlled output paths.
        result = subprocess.run(
            ["curl", "-q", "-fsS", "--max-time", "12", "--max-filesize", str(size),
             "--proto", "=https", url], timeout=15, capture_output=True, check=True,
        )
        if len(result.stdout) != size or hashlib.sha256(result.stdout).hexdigest() != digest:
            raise ValueError(f"unexpected content for {path}")
        (directory / Path(path).name).write_bytes(result.stdout)


def measure(checkout):
    """Audit the catalogue, confirm the fusion proof binding and report source costs."""
    start = time.monotonic()
    # Keep the full strict catalogue audit ahead of any network access.
    selected = next(row for row in list(select(read_tables(checkout))) if row["number"] == 338)
    if selected["flags"] or selected["proofFile"] != PROOF:
        raise ValueError("unexpected fusion candidate")
    audited = time.monotonic()
    with tempfile.TemporaryDirectory() as tmp:
        directory = Path(tmp)
        snapshot(directory)
        files = [path.stat() for path in directory.iterdir()]
        check = (directory / "R0338.lean").read_text()
        proof_name = "TemperleyLiebB.su2_level_k_fusion_rules_proved"
        if f'@{selected["declaration"]} := @{proof_name}' not in check:
            raise ValueError("unexpected proof binding")
        imports = (directory / "Mathlib.lean").read_text().splitlines()
        return {
            "commit": PIN, "result": selected["number"], "proof": proof_name,
            "toolchain": (directory / "lean-toolchain").read_text().strip(),
            "mathlib": MATHLIB,
            "mathlibRootModules": sum(line.startswith("public import Mathlib.") for line in imports),
            "auditSeconds": round(audited - start, 3),
            "snapshotSeconds": round(time.monotonic() - audited, 3),
            "fileBytes": sum(s.st_size for s in files),
            "allocatedBytesIncludingDirectory": 512 * (
                directory.stat().st_blocks + sum(s.st_blocks for s in files)),
            "status": "source-only",
        }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("checkout", type=Path)
    print(json.dumps(measure(parser.parse_args().checkout), indent=2))
