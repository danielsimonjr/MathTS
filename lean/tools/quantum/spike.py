"""Manual R0338 trial on Linux x86-64. Does not alter the default Lean installation."""

import argparse
from contextlib import contextmanager
import json
import os
from pathlib import Path
import platform
import shutil
import subprocess
import tempfile
import time

from select_results import PIN
from stage import LEAN, cache, compiler, host, packages, stage

HERE = Path(__file__).resolve().parent
MODULE = "Canon.TemperleyLieb.Fusion.Proofs"
PROOF = "TemperleyLiebB.su2_level_k_fusion_rules_proved"


def isolated(root, command, seconds=180):
    """Allow project writes only to the disposable Lake tree. Never share the host environment."""
    project = root / "qt/library"
    args = [
        "bwrap", "--unshare-all", "--die-with-parent", "--new-session", "--clearenv",
        "--ro-bind", "/usr", "/usr", "--symlink", "usr/bin", "/bin",
        "--symlink", "usr/lib", "/lib", "--symlink", "usr/lib64", "/lib64",
        "--proc", "/proc", "--dev", "/dev", "--tmpfs", "/tmp", "--dir", "/tmp/home",
        "--setenv", "HOME", "/tmp/home", "--setenv", "PATH", "/lean/bin:/usr/bin:/bin",
        "--setenv", "LEAN_NUM_THREADS", "3", "--setenv", "MATHLIB_CACHE_DIR", "/cache",
        "--setenv", "GIT_CONFIG_NOSYSTEM", "1", "--setenv", "GIT_TERMINAL_PROMPT", "0",
        "--ro-bind", root / LEAN, "/lean", "--ro-bind", root / "job", "/job",
        "--ro-bind", root / "cache", "/cache", "--ro-bind", project, "/project",
        "--bind", project / ".lake", "/project/.lake", "--chdir", "/project",
        "--", "prlimit", "--as=34359738368", "--cpu=" + str(seconds),
        "--fsize=600000000", "--", *command,
    ]
    with tempfile.TemporaryFile() as logs:
        result = subprocess.run(args, env={"PATH": "/usr/bin:/bin"}, stdin=subprocess.DEVNULL,
                                stdout=logs, stderr=logs, timeout=seconds)
        length = logs.tell()
        if result.returncode:
            logs.seek(max(0, length - 2048))
            tail = repr(logs.read()).replace("::", ": :").replace("##[", "# #[")
            raise RuntimeError("Isolated command failed: " + tail)
        if length > 2097152:
            raise ValueError("Isolated output size limit")
        logs.seek(0)
        return logs.read()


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
                                      MODULE, PROOF, "strict", "no", ""], 300)
                verify(output, "proof", raw)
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
