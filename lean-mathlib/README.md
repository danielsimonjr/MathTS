# Real-analysis checks

The [#3040 trial](https://github.com/danielsimonjr/MathTS/actions/runs/51980112402/job/160714385944)
checked all ten statements on Lean and Mathlib 4.37.1. The full cache download
took 68.277 s and produced 482,608,812 bytes in 9,211 compressed files. The
working directory used 8,740,761,600 bytes after unpacking. The selected
imports took 1.565 s in a fresh process. A second process loaded the modules
and checked the ten statements in 1.365 s with a warm filesystem cache.

The weekly job downloads only the selected dependency closure. A manual run
of **Lean model checks** with the Mathlib input selected measures the whole
cache when at least 24 GiB is free. Both run the source here in a disposable
checkout using Mathlib's own pinned manifest. Neither saves the build or
cache. Changes to this project never add Mathlib to the core Lean build or
to pull-request checks.

For a local build use the pinned toolchain, then run `lake update`,
`lake exe cache get` and `lake build` here. These commands download third-party
code and execute its build configuration. For a measured run, see the
[runner instructions](../lean/tools/mathlib-spike/README.md).

These theorems concern mathematical real numbers. In particular the square
root product needs two nonnegative factors and real powers use positive
bases. Keep these conditions when interpreting results in MathTS. The
identities do not establish binary64 accuracy or verify arbitrary rewrites.
