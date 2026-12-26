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
Repeat this inexpensive check when revising the pin.

## Manual extraction preflight for #3048

Use the CSV directory from the preceding step, Linux, Python 3.10+ and curl
8.4+ with HTTPS. Run only on demand, outside CI.

```sh
python3 -B preflight.py "$root"
```

The probe rechecks the strict catalogue filter before any network requests.
For result 338, it reads the build settings, lockfile, statement, proof and
check module, plus the pinned Mathlib import index. It checks the byte count
and SHA-256 of each response, using seven fixed HTTPS requests with no
redirects, at most 12 seconds each. A temporary directory holds the files
until measurement. No upstream source is loaded into Lean or run.

On Linux x86-64, the audit took 1.046 s and downloading and checking those
seven files took 0.909 s. They used 470,099 bytes, or 491,520 allocated
bytes including the directory, excluding the existing CSVs. The check file
links the statement to `TemperleyLiebB.su2_level_k_fusion_rules_proved`.
This measures source retrieval only. There is no kernel check, compiled
extraction timing or declaration JSON from this probe.

### Decision

Stop before installing dependencies under a 9 GB additional disk budget.
Repeat the small probe when changing the pin. Defer a build until the
following two constraints are addressed.

1. The upstream [build](https://github.com/formal-math-library/quantum-topology/tree/4934c65b02a1a91fbdcd7ddc4a69bfd1e335ccbf/library)
   requires Lean 4.33.1 and Mathlib `0df444a360eaa60ab8c11dca51a86af692955474`.
   The [extractor](../Extract/README.md) accepts a single standalone module
   under Lean 4.37.1. Even the small fusion proof imports four Canon modules.
   A checked multi-module reader for the matching toolchain is required.
   Keep the current version, path and audit checks intact.
2. The default full Mathlib cache plus toolchain projects to about 10.8 GB
   before the source checkout, compressed caches and build output. This is
   a planning estimate, with uncertain module sizes. The issue estimates
   another 5.4 GB for a full checkout. A sparse source checkout and
   [module-specific cache](https://github.com/leanprover-community/mathlib4/blob/0df444a360eaa60ab8c11dca51a86af692955474/Cache/README.md)
   could reduce that cost. The seven files alone do not determine the
   transitive build closure.

The estimate uses decimal GB. The [4.33.1 Linux archive](https://api.github.com/repos/leanprover/lean4/releases/tags/v4.33.1)
is 570,405,234 bytes. Scaling by the existing 4.37.1 installation's
3,484,985,673 bytes divided by its 661,235,214 byte archive gives 3.01 GB.
As a proxy for cache artifacts, the installed 4.37.1 `lib/lean/{Init,Std,Lean}`
trees contain 2,336,537,610 regular file bytes for 2,481 `.olean` files.
Multiplying this average by the 8,311 Mathlib submodules directly listed
in the pinned index gives 7.83 GB. Neither estimate is a lower bound.

For a future run, stage verified sources and cache blobs separately from
execution. Use a disposable, disk-quota-limited, network-isolated environment
for all Lake and Lean steps, including configuration. Start with
`Check.R0338` alone and collect wall time and peak disk separately for
staging, cache unpacking, building and extraction. Review the printed axioms
and exact proof declaration before considering JSON for import. Preserve
the original licences, notices and strict fault filter.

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
