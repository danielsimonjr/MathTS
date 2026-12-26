# Mathlib runner measurement

This is the disposable cost trial for [#3040](https://github.com/danielsimonjr/MathTS/issues/3040).
It checks the first ten [real-analysis targets](../../../docs/audit/simplify-rules.md)
in order. The fourth target keeps both nonnegative factor conditions.
The Mathlib identity also holds for a negative second factor because
`Real.sqrt` assigns zero there. That convention cannot justify removing
the condition from a real-valued MathTS rewrite.

Run from the repository root in a fresh Linux runner step after
`bash lean/scripts/install-ci.sh` has populated `LEAN_SYSROOT` and
`PATH` for subsequent steps.

```sh
python3 lean/tools/mathlib-spike/measure.py
```

Use a read-only checkout without persisted credentials. This script
downloads and runs Mathlib's cache tooling. It shallow-clones the
`v4.37.1` tag, checks the commit and toolchain before running Lake, and
uses Mathlib's own pinned manifest. It never runs `lake update` or
modifies the core Lake project. The fresh download directory and checkout
are deleted after the measurement. It does not restore or save an
Actions cache.

The default invocation fetches the import closure of the four named
modules. Use `--full` on a separate runner with at least 24 GiB free
after installing Lean to measure the entire upstream cache. This is a
preflight threshold, not an estimate of the required capacity. Both
modes stop the running command if free space drops below 1 GiB at a
one-second sample. A failed run keeps a partial report.

## Reading the report

The JSON goes to the step summary and
`$RUNNER_TEMP/mathlib-spike.json`. The step output `report` holds the
path. Record the mode and pinned revision alongside the following values.

- `cache_get_seconds` includes dependency preparation, building the
  cache tool, downloading and unpacking. Checkout time is separate.
- `ltar_bytes` is the sum of retained compressed archive sizes. Compare
  that to the unused repository quota for an archive-only cache. It
  excludes transfer overhead and does not measure Actions archive size.
- `mathlib_build_bytes` is the disk allocation of the Mathlib build.
  `project_bytes` includes that build, source and dependencies.
  `workspace_bytes` also includes the download directory. These sizes
  overlap. The toolchain is already installed before the measurement.
- `imports_seconds` is a separate process importing exactly the same
  modules. `ten_targets_seconds` includes both imports and all ten
  proofs. Both include Lake startup, and the second benefits from a
  warm OS page cache. Their difference is not a precise proof-only time.

A successful check has `stage = complete` and `targets_checked = 10`.
This trial measures elaboration of the ten stated real identities.
It makes no changes to the simplifier or its supported numeric domains.
Run `python3 -B lean/tools/mathlib-spike/test_measure.py` for an offline
test of the measurement script with simulated process and disk results.

## Reader probe

With `--reader`, include `Mathlib.Algebra.Polynomial.Basic` in the cache
selection. Compile [Probe.lean](Probe.lean) and load its module in an
unprivileged bubblewrap namespace. The child has no network and sees
only the pinned project, toolchain, probe, extractor, cache and system
utilities. It can write to scratch storage and the disposable Lake tree.
The host checks schema version, binder scope, declaration identities,
status and equation availability. This probe requires Node 24 and
bubblewrap. The separate compiler and cache setup still need network
access.

`reader_seconds` covers compilation, loading, extraction and validation.
`reader.output_bytes` includes whitespace and metadata. The per-declaration
entries measure minified UTF-8 JSON for the type and equation trees only.
A theorem with no executable equations contributes zero equation bytes.
These numbers measure one definition and its unfolding theorem over
integer polynomials. They give no bound for arbitrary Mathlib declarations.

## Finite operations

[operations.json](operations.json) lists eight operation targets for
reviewed translations. Run `node lean/tools/mathlib-spike/check-finite.mjs`
for the offline tests. With `--reader` the sandbox also runs
[Finite.lean](Finite.lean). Compare the output with exact bigint evaluations
of sums, products, ranges, finite universes, cardinalities, filters and an
integer matrix product above the safe integer range. For the noncomputable
Laurent monomial, Lean checks the coefficient law. The adapter uses a
singleton map with an integer exponent. Test both present and absent
coefficients.

Finite sets use arrays of distinct naturals. A universe here means the
values of `Fin n`. Enumeration stops at 65,536 elements. Matrices must be
nonempty and at most 128 by 128. The operation table handles selected
instances only. General compiler instance selection and automatic
translation of arbitrary Mathlib bodies remain unsupported. Callbacks
must be trusted functions. No text in extraction data is executed.

### Measured result

The [hosted full-cache run](https://github.com/danielsimonjr/MathTS/actions/runs/51984683609/job/160728947738)
took 64.629 seconds to retrieve the cache. Scratch allocation reached
8,740,732,928 bytes. The reader stage took 4.706 seconds including the
eight finite operation checks. The complete Polynomial document occupied
11,312 bytes. The definition type took 482 bytes and its equations
3,129 bytes when minified. The theorem type took 3,127 bytes and had no
executable equations. These specific examples fit the 2 MiB output limit.
