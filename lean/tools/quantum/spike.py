"""Manual R0338 trial on Linux x86-64. Does not alter the default Lean installation."""

import argparse
from contextlib import contextmanager
import json
import os
from pathlib import Path
import platform
import shutil
import sys
import tempfile
import time

from select_results import PIN
from stage import LEAN, cache, compiler, host, packages, stage

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from isolated import sandbox
MODULE = "Canon.TemperleyLieb.Fusion.Proofs"
PROOF = "TemperleyLiebB.su2_level_k_fusion_rules_proved"


def isolated(root, command, seconds=180):
    """Bind the pinned project, compiler, driver and downloaded cache."""
    return sandbox(root / "qt/library", root / LEAN, root / "job", root / "cache",
                   command, seconds)


def verify(output, mode, raw):
    """Publish only schema-checked JSON to the caller's new output directory."""
    with tempfile.NamedTemporaryFile() as temp:
        temp.write(raw)
        temp.flush()
        host(["node", HERE / "verify.mjs", mode, temp.name], HERE)
    (output / (mode + ".json")).write_bytes(raw)


def run(root, output, full):
    """Run a compiler compatibility test and optionally the full selected build."""
    metrics = {"commit": PIN, "compiler": LEAN, "stages": {}, "complete": False}
    started = time.monotonic()

    @contextmanager
    def measure(name):
        """Record wall time and allocated scratch bytes even at a failed boundary."""
        print(name, flush=True)
        start = time.monotonic()
        step = metrics["stages"][name] = {"ok": False}
        try:
            yield
            step["ok"] = True
        finally:
            step["seconds"] = round(time.monotonic() - start, 3)
            step["allocatedBytes"] = int(host(["du", "-sB1", root], root).split()[0])
            print(json.dumps(step), flush=True)

    try:
        with measure("compiler"):
            compiler(root)
            (root / "job").mkdir()
            (root / "cache").mkdir()
            shutil.copy(HERE / "CacheKeys.lean", root / "job")
            shutil.copy(HERE.parent / "Extract/Main.lean", root / "job/Extract.lean")
            shutil.copy(HERE.parent / "Extract/fixtures/LeanFixture.lean", root / "job")
        if full:
            with measure("strictSelectionAndSparseSource"):
                imports = stage(root)
                metrics["directMathlibImports"] = len(imports)
            with measure("pinnedDependencies"):
                packages(root)
        else:
            (root / "qt/library/.lake").mkdir(parents=True)
        with measure("compatibility"):
            raw = isolated(root, ["sh", "-ec",
                "cd /job; lean -o /tmp/LeanFixture.olean LeanFixture.lean; "
                "LEAN_PATH=/tmp lean --run /job/Extract.lean LeanFixture "
                "LeanFixture.natSub,LeanFixture.ratSub,LeanFixture.shadow strict no ''"])
            verify(output, "smoke", raw)
        if full:
            adapter = ["lake", "env", "lean", "--run", "/job/CacheKeys.lean"]
            with measure("resolveCache"):
                isolated(root, ["lake", "build", "Cache.Hashing"])
                raw = isolated(root, [*adapter, "keys", *imports])
            with measure("downloadCache"):
                cache(root, raw)
            with measure("unpackCache"):
                isolated(root, [*adapter, "unpack", *imports], 360)
            with measure("buildCheck"):
                isolated(root, ["lake", "build", "Check.R0338"], 1800)
            with measure("extractProof"):
                raw = isolated(root, ["lake", "env", "lean", "--run", "/job/Extract.lean",
                                      MODULE, PROOF, "display", "no", ""], 300)
                verify(output, "proof", raw)
                metrics["proofBytes"] = len(raw)
                print("Validated display bytes", len(raw), flush=True)
        metrics["complete"] = True
    finally:
        metrics["elapsedSeconds"] = round(time.monotonic() - started, 3)
        (output / "metrics.json").write_text(json.dumps(metrics, indent=2) + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True, help="a new directory for results")
    parser.add_argument("--build-r0338", action="store_true", help="also run the pinned upstream build")
    args = parser.parse_args()
    if platform.system() != "Linux" or platform.machine() != "x86_64" or os.getuid() == 0:
        raise RuntimeError("Use an unprivileged Linux x86-64 runner")
    target = args.output.resolve()
    target.mkdir(mode=0o700)
    with tempfile.TemporaryDirectory(dir=target.parent) as tmp:
        run(Path(tmp), target, args.build_r0338)
