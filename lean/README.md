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
