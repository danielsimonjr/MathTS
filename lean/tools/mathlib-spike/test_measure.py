"""Offline smoke tests. No git process, Lake build, or download."""
import json
import os
from pathlib import Path
from types import SimpleNamespace
import tempfile
import unittest
from unittest.mock import patch

import measure


class Spike(unittest.TestCase):
    """Exercise the target selection and measurement lifecycle without a network."""
    def test_targets(self):
        """Require the ten audit statements and a restricted import list."""
        source = measure.TARGETS.read_text()
        modules = measure.inputs(source)
        self.assertIn("Mathlib.Analysis.SpecialFunctions.Pow.Real", modules)
        self.assertNotIn("Mathlib", modules)
        with self.assertRaises(ValueError):
            measure.inputs(source.replace("theorem target05", "theorem omitted"))

    def test_disposable_run(self):
        """Check the report, process order, cleanup and full-cache space guard."""
        commands = []

        class FakeProcess:
            """Simulate a successful checkout, cache download or Lean invocation."""
            def __init__(self, command, cwd, env, **kwargs):
                """Record the command and its isolated working environment."""
                self.command = command
                commands.append(command)
                self.cwd = cwd
                self.env = env

            def __enter__(self):
                """Expose the simulated process to the measurement routine."""
                return self

            def __exit__(self, *args):
                """Leave the simulated process context without suppressing errors."""
                pass

            def wait(self, timeout):
                """Create the expected fixture files or validate the Lean source path."""
                if self.command[0] == "git":
                    repo = Path(self.command[-1])
                    repo.mkdir()
                    (repo / "lean-toolchain").write_text("leanprover/lean4:" + measure.TAG)
                elif self.command[1] == "exe":
                    (Path(self.env["MATHLIB_CACHE_DIR"]) / "example.ltar").write_bytes(b"123")
                else:
                    self.assert_input()
                return 0

            def assert_input(self):
                """Require the requested probe to exist before simulating a successful check."""
                if not (self.cwd / self.command[-1]).is_file():
                    raise ValueError("Lean input missing")

        def output(cmd, **kwargs):
            """Return deterministic revision, disk and toolchain probe results."""
            if cmd[0] == "git":
                return measure.REVISION
            if cmd[0] == "du":
                return b"100\tpath"
            return "Lean (version 4.37.1, Linux)"

        with tempfile.TemporaryDirectory() as root:
            env = {"RUNNER_TEMP": root, "LEAN_SYSROOT": "/test", "PATH": "/usr/bin",
                   "GITHUB_OUTPUT": root + "/outputs", "GITHUB_STEP_SUMMARY": root + "/summary"}
            with patch.dict(os.environ, env, clear=True), patch("sys.argv", ["measure.py"]), \
                    patch.object(measure.subprocess, "Popen", FakeProcess), \
                    patch.object(measure.subprocess, "check_output", output), \
                    patch.object(measure.shutil, "disk_usage", return_value=SimpleNamespace(free=5 * measure.GIB)):
                measure.main()
                with self.assertRaises(RuntimeError):
                    measure.measure({}, Path(root), True)
            report = Path(root) / "mathlib-spike.json"
            data = json.loads(report.read_text())
            self.assertEqual(data["targets_checked"], 10)
            self.assertEqual(data["ltar_bytes"], 3)
            self.assertEqual(commands[1][1:], ["exe", "cache", "get", *data["modules"]])
            self.assertEqual(commands[-1][-1], "ProbeTargets.lean")
            self.assertEqual(Path(env["GITHUB_OUTPUT"]).read_text(), f"report={report}\n")
            self.assertFalse(Path(commands[0][-1]).exists())


if __name__ == "__main__":
    unittest.main()
