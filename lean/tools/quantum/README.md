# Quantum topology catalogue

The 51 rows in `candidates.json` map finite test targets to results from
[Quantum topology in Lean](https://github.com/formal-math-library/quantum-topology/tree/4934c65b02a1a91fbdcd7ddc4a69bfd1e335ccbf)
(2026 Anthropic PBC and contributors, see [NOTICE](NOTICE)). The selection
retains numeric IDs, declaration names and proof paths and adds proposed
MathTS targets and audit flags. The upstream metadata is licensed under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). This directory
contains no upstream Lean code. Before redistributing code, preserve the
Apache-2.0 licence, attribution and applicable Mathlib notices.

A target names an intended comparison in #3053 or #3054. It need not be
available in MathTS yet. For example, test reduced Burau matrices against
the cited counterexamples to faithfulness. Never infer braid equality
from equal matrices. Check the Jones special values after converting the
variable and normalization, and compare SU(2) fusion with the truncated
Clebsch–Gordan rule. For each target, check the hypotheses against the
proof and obtain independent test data before making correctness claims.

## Reproduce the selection locally

Run from this directory with Python 3.10 or later. Only seven CSV files
are required. The download is manual and excluded from normal CI.

```sh
set -eu
root=$(mktemp -d)
pin=4934c65b02a1a91fbdcd7ddc4a69bfd1e335ccbf
mkdir "$root/audit" "$root/pinnacles"
for table in audit/known-faults pinnacles/results pinnacles/definitions \
  pinnacles/definitions-under-review pinnacles/claims-lean-contradicts \
  pinnacles/openly-stated-differences pinnacles/files-beneath; do
  curl -fsSL "https://raw.githubusercontent.com/formal-math-library/quantum-topology/$pin/$table.csv" -o "$root/$table.csv"
done
python3 -B test_selection.py
python3 select_results.py "$root" > "$root/candidates.json"
diff -u candidates.json "$root/candidates.json"
```

The script verifies the original bytes including line endings. It rejects
missing proofs, disputed declarations and affected files or pinnacles.
It joins known definition faults to the files beneath each pinnacle.
The filter is conservative because a shared file may include unrelated
definitions. Use `--inspect` only to review flagged candidates.

The tables occupied 8,091,110 bytes. Local selection and comparison took
0.28 seconds excluding downloads. All 51 candidates passed the filter.
Repeat this inexpensive check when revising the pin. Full Lean extraction,
including Mathlib cache time and disk consumption, remains unmeasured.

## Evidence limits

The upstream authors report distributed builds and axiom checks. They
did not build this snapshot in one run. Matching the literature relied
largely on AI and lacks mathematical peer review. Some results challenge
published claims. Of 421 pinnacles, 380 were reported fully proved.
Of 1,883 catalogue rows, 1,819 have status `proved`. The rest include
58 statements without proof, in addition to material outside this table.
An empty flag list gives no independent assurance about any proof.

Use the indexed proof file. Statement files deliberately admit claims
and the proof declaration name cannot reliably be guessed from a suffix.
Prefer finite computations such as `jonesAt` and `bracketAt` over their
noncomputable wrappers. Reserve purely conceptual results for links to
the original source until a concrete reader use case emerges.
