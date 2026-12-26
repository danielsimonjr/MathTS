"""One disposable runner measurement. No dependency on the core Lake project."""
import argparse
import json
import os
from pathlib import Path
import re
import shutil
import signal
import subprocess
import sys
import tempfile
import time

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from isolated import sandbox

TAG = "v4.37.1"
REVISION = "58f6e1abecd1dd1ec62c854c5c1d0aa266502bcf"
REMOTE = "https://github.com/leanprover-community/mathlib4.git"
GIB = 1024**3
TARGETS = Path(__file__).resolve().parents[3] / "lean-mathlib" / "Targets.lean"


def inputs(source):
    """Validate the ten named statements and return their explicit Mathlib imports."""
    names = re.findall(r"^theorem (\w+)", source, re.M)
    if names != [f"target{i:02d}" for i in range(1, 11)]:
        raise ValueError("Expected exactly the ten audit targets")
    modules = re.findall(r"^import (Mathlib\.[\w.]+)$", source, re.M)
    if not modules or len(modules) != source.count("import "):
        raise ValueError("Expected explicit Mathlib imports")
    return modules


def size(directory):
    """Return allocated disk bytes, or zero for an absent directory."""
    if not directory.is_dir():
        return 0
    return int(subprocess.check_output(["du", "-s", "-B1", directory]).split()[0])


def probe(repo, root, downloads):
    """Load only the pinned modules and measure a real Polynomial signature and equation."""
    driver = repo.parent / "job"
    driver.mkdir()
    shutil.copy(HERE / "Probe.lean", driver)
    shutil.copy(HERE.parent / "Extract/Main.lean", driver / "Extract.lean")
    raw = sandbox(repo, root, driver, downloads, [
        "lake", "env", "sh", "-ec",
        "lean -R /job -o /tmp/Probe.olean /job/Probe.lean && "
        'LEAN_PATH="/tmp:$LEAN_PATH" lean --run /job/Extract.lean Probe '
        "ReaderProbe.twice,ReaderProbe.twice_def strict no ''",
    ])
    result = json.loads(subprocess.check_output(["node", HERE / "probe.mjs"], input=raw))
    shutil.copy(HERE / "Finite.lean", driver)
    values = sandbox(repo, root, driver, downloads, [
        "lake", "env", "lean", "--run", "/job/Finite.lean"
    ])
    subprocess.run(["node", HERE / "check-finite.mjs", "--live"], input=values, check=True)
    result["finite_operations"] = 8
    return result


def measure(metrics, temp, full, reader=False):
    """Measure checkout, cache retrieval and proof checks in a disposable workspace."""
    source = TARGETS.read_text()
    modules = inputs(source)
    if reader:
        for filename in ("Probe.lean", "Finite.lean"):
            modules.extend(re.findall(r"^import (Mathlib\.[\w.]+)$", (HERE / filename).read_text(), re.M))
    metrics["modules"] = modules
    repo = temp / "mathlib"
    downloads = temp / "downloads"
    downloads.mkdir()
    root = Path(os.environ["LEAN_SYSROOT"])
    lake = str(root / "bin/lake")
    env = dict(os.environ, PATH=f"{root}/bin:{os.environ['PATH']}",
               MATHLIB_NO_CACHE_ON_UPDATE="1", MATHLIB_CACHE_DIR=str(downloads),
               XDG_CACHE_HOME=str(temp / "cache"))
    env.pop("MATHLIB_USE_LAKE_CACHE", None)
    env.pop("LEAN_PATH", None)

    def check_space():
        """Track the minimum free space and stop before exhausting runner storage."""
        free = shutil.disk_usage(temp).free
        metrics["min_free_bytes"] = min(metrics.get("min_free_bytes", free), free)
        if free < GIB:
            raise RuntimeError("Less than 1 GiB remains on the runner")
        return free

    def run(name, command, cwd=repo):
        """Time a command and terminate its process group if disk space runs low."""
        metrics["stage"] = name
        print("+", *command, flush=True)
        start = time.monotonic()
        with subprocess.Popen(command, cwd=cwd, env=env, start_new_session=True) as proc:
            try:
                while True:
                    try:
                        status = proc.wait(timeout=1)
                        break
                    except subprocess.TimeoutExpired:
                        check_space()
            except BaseException:
                if proc.poll() is None:
                    os.killpg(proc.pid, signal.SIGKILL)
                raise
            finally:
                metrics[name + "_seconds"] = round(time.monotonic() - start, 3)
        if status:
            raise subprocess.CalledProcessError(status, command)
        check_space()

    metrics["initial_free_bytes"] = check_space()
    if full and metrics["initial_free_bytes"] < 24 * GIB:
        raise RuntimeError("Full mode needs at least 24 GiB free after installing Lean")
    run("checkout", ["git", "clone", "--depth=1", "--branch", TAG, "--single-branch",
                     REMOTE, str(repo)], cwd=temp)
    metrics["stage"] = "validate"
    revision = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=repo, text=True).strip()
    if revision != REVISION:
        raise RuntimeError(f"Unexpected mathlib commit {revision}")
    pin = (repo / "lean-toolchain").read_text().strip()
    if pin != f"leanprover/lean4:{TAG}":
        raise RuntimeError(f"Unexpected mathlib toolchain {pin}")
    version = subprocess.check_output([root / "bin/lean", "--version"], text=True).strip()
    if f"version {TAG[1:]}," not in version:
        raise RuntimeError(f"Unexpected Lean version {version}")
    metrics["lean_version"] = version
    metrics["checkout_bytes"] = size(repo)
    try:
        # Use mathlib's own manifest. No downstream lake update or full lake build.
        run("cache_get", [lake, "exe", "cache", "get", *([] if full else modules)])
    finally:
        files = list(downloads.rglob("*.ltar"))
        metrics.update(ltar_count=len(files), ltar_bytes=sum(f.stat().st_size for f in files),
                       cache_directory_bytes=size(downloads),
                       mathlib_build_bytes=size(repo / ".lake/build"),
                       project_bytes=size(repo), workspace_bytes=size(temp))
    if not files:
        raise RuntimeError("No compressed Mathlib cache files found in the empty cache directory")
    # Separate Lean processes. The second benefits from the OS page cache.
    imports = "".join(f"import {name}\n" for name in modules)
    (repo / "ProbeImports.lean").write_text(imports)
    (repo / "ProbeTargets.lean").write_text(source)
    for stage, filename in [("imports", "ProbeImports.lean"), ("ten_targets", "ProbeTargets.lean")]:
        run(stage, [lake, "env", "lean", "-DwarningAsError=true", filename])
    metrics["targets_checked"] = 10
    if reader:
        metrics["stage"] = "reader"
        start = time.monotonic()
        metrics["reader"] = probe(repo, root, downloads)
        metrics["reader_seconds"] = round(time.monotonic() - start, 3)
    metrics["stage"] = "complete"


def main():
    """Select the cache scope and publish metrics even when the trial fails."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--full", action="store_true", help="get the full Mathlib cache")
    parser.add_argument("--reader", action="store_true", help="measure Polynomial extraction")
    args = parser.parse_args()
    full = args.full
    base = Path(os.environ.get("RUNNER_TEMP", tempfile.gettempdir())).resolve()
    report = base / "mathlib-spike.json"
    metrics = {"tag": TAG, "revision": REVISION, "mode": "full" if full else "selected",
               "stage": "setup", "targets_checked": 0}
    try:
        with tempfile.TemporaryDirectory(dir=base, prefix="mathts-spike-") as path:
            measure(metrics, Path(path), full, args.reader)
    finally:
        text = json.dumps(metrics, indent=2) + "\n"
        report.write_text(text)
        print(text, flush=True)
        if os.environ.get("GITHUB_STEP_SUMMARY"):
            with open(os.environ["GITHUB_STEP_SUMMARY"], "a") as summary:
                summary.write("## Mathlib runner measurement\n\n\x60\x60\x60json\n" + text + "\x60\x60\x60\n")
        if os.environ.get("GITHUB_OUTPUT"):
            with open(os.environ["GITHUB_OUTPUT"], "a") as output:
                output.write(f"report={report}\n")


if __name__ == "__main__":
    main()
