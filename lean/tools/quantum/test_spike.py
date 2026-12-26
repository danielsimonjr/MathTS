"""Offline checks for the network and version boundaries of the manual trial."""

from pathlib import Path
import subprocess
import unittest
from unittest.mock import patch

import stage


class SpikeTests(unittest.TestCase):
    """The isolated hash producer cannot choose a URL or invoke an unaudited checkout."""

    def test_rejects_unreviewed_keys_before_network(self):
        """Reject malformed names and valid-looking requests from a changed toolchain."""
        with patch.object(stage, "download") as get:
            for raw in (b"", b"../source\n", b"f" * 16 + b".ltar\n",
                        b"0000000000000000.ltar\n" * 3748):
                with self.assertRaises(ValueError):
                    stage.cache(Path("."), raw)
            get.assert_not_called()

    def test_host_environment(self):
        """No Git or GitHub secrets travel to the download client."""
        with patch.dict(stage.os.environ, {"GH_TOKEN": "unavailable", "GIT_ASKPASS": "bad"}), \
             patch.object(subprocess, "run") as run:
            stage.git(Path("."), "init")
            env = run.call_args.kwargs["env"]
            self.assertNotIn("GH_TOKEN", env)
            self.assertNotIn("GIT_ASKPASS", env)
            self.assertEqual(env["GIT_ALLOW_PROTOCOL"], "https")
            self.assertEqual(env["GIT_TERMINAL_PROMPT"], "0")

    def test_wrong_manifest(self):
        """Refuse unknown dependency origins before running Git."""
        with patch.object(Path, "read_bytes", return_value=b"{}"), patch.object(stage, "fetch") as fetch:
            with self.assertRaisesRegex(ValueError, "Manifest digest"):
                stage.packages(Path("."))
            fetch.assert_not_called()


if __name__ == "__main__":
    unittest.main()
