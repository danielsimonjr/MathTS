"""Offline regressions using synthetic rows, without fetching the upstream library."""

import unittest
import select_results as selection


class SelectionTests(unittest.TestCase):
    def setUp(self):
        self.tables = {key: [] for key in selection.DIGESTS}
        self.tables["results"] = [
            dict(no=str(n), lean_name="Example.clean", pinnacles="a, b", status="proved",
                 proof_file="Proof.lean", statement_file="Statement.lean", check_file="Check.lean")
            for ids in selection.TARGETS.values() for n in ids
        ]

    def test_unique(self):
        rows = list(selection.select(self.tables))
        self.assertEqual(len({r["number"] for r in rows}), 51)

    def test_refuses_direct_and_transitive_flags(self):
        self.tables["files-beneath"].append(dict(pinnacle="b", file="Dependency.lean"))
        for name, row in [
            ("known-faults", dict(declaration="Example.clean")),
            ("known-faults", dict(file="Proof.lean")),
            ("known-faults", dict(pinnacles="other; b")),
            ("claims-lean-contradicts", dict(result="1")),
            ("definitions-under-review", dict(file="Dependency.lean")),
            ("definitions", dict(definition="X", file="Dependency.lean", known_fault="incorrect")),
            ("openly-stated-differences", dict(pinnacle="a")),
        ]:
            with self.subTest(name=name, row=row):
                self.tables[name].append(row)
                with self.assertRaisesRegex(ValueError, "Refusing result 1"):
                    list(selection.select(self.tables))
                self.assertTrue(next(selection.select(self.tables, inspect=True))["flags"])
                self.tables[name].clear()

    def test_statement_without_proof(self):
        self.tables["results"][0]["proof_file"] = ""
        with self.assertRaisesRegex(ValueError, "missing proof"):
            list(selection.select(self.tables))


if __name__ == "__main__":
    unittest.main()
