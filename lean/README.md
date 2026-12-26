# MathTS Lean

Private workspace for experimental Lean 4 integration. The [API guide](../docs/api/lean.md)
describes term generation. See the [architecture decision](../docs/Architecture/lean.md)
for the evidence required to call a result verified.

The normal package build and tests use no Lean binaries. For a trusted local
checkout, install the release listed in `lake/lean-toolchain` yourself using
`elan toolchain install leanprover/lean4:v4.37.1`. Alternatively export
`LEAN_SYSROOT` pointing to a previously unpacked release. From the repository root:

- `bun run lean:build` builds core Lean modules with warnings fatal.
- `bun run lean:test` runs Lake's sandboxed checker on Linux with bubblewrap.
- `LEAN_SYSROOT=/path/to/lean-4.37.1-linux node lean/scripts/check.mjs`
  runs CI replay and declaration inventory checks on Linux.

## Result certificates

On Linux with bubblewrap and the pinned installation, run
`bun lean/scripts/check-certificates.mjs batch.json` from the repository root.
Set `LEAN_SYSROOT` to the installation. The checker accepts an array of data,
generates both modules from that data and checks their statements and proofs
with Lake. Never supply a Lean project or proof text as a certificate.

```json
[
  {
    "version": 1,
    "kind": "polynomial-identity",
    "call": { "fn": "casFactor", "args": ["x^2-1"], "result": "(x-1)*(x+1)" },
    "witness": {}
  }
]
```

The claim is equality of the parsed expressions over Rat wherever defined.
A certificate alone cannot establish that the result originated in a specific
binary, that a factorization is irreducible or that an expansion is canonical.
The seeded corpus in `lean/scripts/polynomials.mjs` records actual MathTS results.
For division or negative powers, supply one assignment satisfying all required
nonzero conditions, e.g. `{"x":"1/2"}`. Use encodeValue for literal strings starting
with a tilde. The CLI returns nonzero on any unresolved or failed item. A failed
proof can reflect a tactic limit. The reported rational counterexample, if found,
shows exactly where equality fails.

The chunk comparison (`bun lean/tools/check-chunk-model.ts`) requires lean on
PATH. The model proves contiguous nonempty coverage after normalization.
The comparison samples TypeScript option handling and materialization.
