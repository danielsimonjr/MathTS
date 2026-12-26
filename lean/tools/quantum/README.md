# Quantum topology catalogue

The 51 rows in `candidates.json` map finite test targets to results from
[Quantum topology in Lean](https://github.com/formal-math-library/quantum-topology/tree/4934c65b02a1a91fbdcd7ddc4a69bfd1e335ccbf)
(2026 Anthropic PBC and contributors, see [NOTICE](NOTICE)). The selection
retains numeric IDs, declaration names and proof paths and adds proposed
MathTS targets and audit flags. The upstream metadata is licensed under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [R0338 display](r0338.json) contains a derived declaration type and no proof body. See [attribution](#attribution-for-the-r0338-display). Before redistributing code, preserve the
Apache-2.0 licence, attribution and applicable Mathlib notices.

A target names an intended comparison in #3053 or #3054. It need not be
available in MathTS yet. For example, test reduced Burau matrices against
the cited counterexamples to faithfulness. Never infer braid equality
from equal matrices. Check the Jones special values after converting the
variable and normalization, and compare SU(2) fusion with the truncated
Clebsch–Gordan rule. For each target, check the hypotheses against the
proof and obtain independent test data before making correctness claims.

See the [source and English comparison](english-comparison.md) for the 51
statement locations, rendering limits and per-result reading notes.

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

### Manual 4.33.1 build and decision

The larger trial uses [the same upstream commit](https://github.com/formal-math-library/quantum-topology/tree/4934c65b02a1a91fbdcd7ddc4a69bfd1e335ccbf/library),
the [Lean 4.33.1 Linux release](https://github.com/leanprover/lean4/releases/tag/v4.33.1)
and Mathlib `0df444a360eaa60ab8c11dca51a86af692955474`. It runs separately
from the normal compiler and never edits the 4.37.1 pin. Run from the
repository root on an unprivileged Linux x86-64 runner with Python 3.10+,
Node 22.18+, Git, curl, GNU tar, zstd, prlimit and Bubblewrap with user
namespaces. Use a disposable runner, no secrets or persisted Git credentials,
and enough space for the compressed assets, sources and unpacked caches.
The output directory must be new.

```sh
# Offline checks against the two committed compiler fixtures.
node lean/tools/quantum/verify.mjs
python3 -B lean/tools/quantum/test_spike.py

# Download only the historical toolchain and check the local extractor.
python3 -B lean/tools/quantum/spike.py --output /tmp/compiler-test

# Also audit, stage, compile and inspect the upstream fusion proof.
python3 -B lean/tools/quantum/spike.py --output /tmp/r0338 --build-r0338
```

`lean-4.33.1.json` records only MathTS's own `LeanFixture.natSub`,
`ratSub` and `shadow`. The unchanged extractor produced the same declarations
as the 4.37.1 fixture apart from trailing spaces in two doc comments.
The comparison normalizes those spaces across versions. Regeneration for
4.33.1 must match exactly after JSON parsing.

The host verifies the toolchain SHA-256, fetches the pinned Git tree with
blob filtering, and runs the strict seven-table audit. It follows the
reviewed R0338 imports, checks the source path list digest and inspects the
additional proof dependencies for flagged files. The verified manifest
pins all nine package revisions. The selected build requires 339 Canon
files plus the check module and 291 direct Mathlib imports. The 3,748
transitive cache filenames are computed offline by pinned Mathlib code
and checked against a committed digest of the sorted list. Only those
filenames may be requested over HTTPS from Mathlib's master and legacy
containers. The filename digest checks the request list, not the contents
of remote binaries. Treat even valid cache archives as untrusted.

Every Lake invocation, cache unpack, compilation and module load runs in a
network-isolated namespace with an empty home. Only a temporary Lake
directory and private temporary storage are writable to the compiler.
No untrusted build executes on the host. The final target is
`lake build Check.R0338`. The extractor loads the indexed proof module
directly and requires the full `_proved` name, a matching module and
compiler, a valid schema and only the usual allowed axioms. Never use the
statement module as a substitute or enable inspection mode to bypass a
failure.

The output contains `metrics.json`, `smoke.json` after compiler validation
and `proof.json` only after a successful strict extraction. Disk figures
are allocated scratch bytes sampled after each stage, excluding the output
directory. They are not continuous peak measurements. Do not publish or
commit upstream JSON automatically. Review the statement, dependencies,
axioms, attribution and licensing first. A result remains unchecked until
independent replay.

#### Hosted build and display limits

The [first hosted trial](https://github.com/danielsimonjr/MathTS/actions/runs/51982020408)
downloaded the selected cache in 91.117 seconds and unpacked it in 17.095
seconds. The proof target built in 547.853 seconds. The scratch tree
occupied 7,809,011,712 bytes. Full extraction then exceeded the 2 MiB
output limit. No JSON proof was accepted in that run.

The retry uses a theorem-only display mode for the selected proof. Its
axiom checks and size limit are identical. It retains binder identities,
explicit arguments and the positions and printed types of implicit
arguments. Applications inside implicit arguments become unsupported
nodes containing pretty-printed text. The result uses compact JSON.
This loses details of instance construction, so it is unsuitable for
translation or verification. The regular extractor remains unchanged
for definitions and for strict, full theorem output. After extraction,
compare the display in all three formats against the English catalogue.

#### Local measurement and decision

A fresh trial with 17 GB of scratch headroom stopped after 82.196 s. The
compiler installation took 28.719 s, sparse audit and source staging
13.062 s, dependencies 14.389 s, compiler compatibility 7.627 s and cache
resolution 17.702 s. At that point the scratch directory occupied
3,298,062,336 bytes. The network proxy refused HTTPS CONNECT to
`lakecache.blob.core.windows.net` with HTTP 403 for both official
containers. The first cache file, `001270fd056315d0.ltar`, transferred
zero bytes. A separate uncached build attempt completed 66 dependency
builds in 57.103 s before the one-minute trial ended. It did not reach
the proof.

#### Completed hosted run

The [second hosted run](https://github.com/danielsimonjr/MathTS/actions/runs/51984681007/job/160728920042)
completed in 463.476 seconds. Building the target took 364.936 seconds,
extraction and validation took 4.842 seconds and the scratch tree reached
7,809,019,904 bytes. The [metrics](r0338-metrics.json) refer to the original
139,404-byte compact output. The checked-in copy omits the documentation
comment and uses repository formatting. It retains 220 dependency names
and all three permitted axioms. The manual job compares the normalized
record with fresh compiler output. No other declaration was selected by
this trial.

Repeat manually for changes to this extraction route or an audited pin
update. Do not put this checkout on the default pull-request path.
Its result is suitable for a display comparison only. No proof term or
claim of correctness of the MathTS fusion implementation is imported.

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

## Attribution for the R0338 display

The JSON metadata is derived from
[Canon.TemperleyLieb.Fusion.Proofs](https://github.com/formal-math-library/quantum-topology/blob/4934c65b02a1a91fbdcd7ddc4a69bfd1e335ccbf/library/Canon/TemperleyLieb/Fusion/Proofs.lean)
from _Quantum topology in Lean_, copyright 2026 Anthropic PBC and
contributors. See [NOTICE](NOTICE). The upstream Lean code uses the
[Apache License 2.0](LICENSE-APACHE-2.0). Non-code text uses
[Creative Commons Attribution 4.0](LICENSE-CC-BY-4.0). Those terms
continue to apply to the respective upstream material.

MathTS extracted the elaborated type, binder IDs, declaration metadata,
axioms and dependency names. This is a structured display of a statement.
It contains no proof body. Implicit applications have been replaced by
printed unsupported nodes. Whitespace has been normalized for review.
The extractor checks permitted axioms. The record retains its unchecked
status and cannot stand in for a proof certificate or a numeric oracle.
