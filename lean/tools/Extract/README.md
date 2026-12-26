# Inspect a standalone Lean module

From the repository root, set `LEAN_SYSROOT` to a previously installed Lean 4.37.1
Linux release. Use Node 22.18+ and bubblewrap with unprivileged namespaces.

```sh
node lean/tools/Extract/extract.mjs --module LeanFixture \
  --decl LeanFixture.natSub,LeanFixture.ratSub --out /tmp/subtraction.json
node lean/tools/Extract/check.mjs
```

The first command reads `fixtures/LeanFixture.lean` next to the extractor.
For another standalone file `M.lean`, pass `--source /path/to/directory --module M`
and specify fully qualified declaration names. Supply `--dependencies` to include
same-module dependencies in breadth-first order. The comma-separated
`--stop` list includes the named boundaries and stops traversal there.
Imported library modules remain outside the closure.

The second command compares fresh compiler output to the versioned JSON in
`lean/tests/fixtures/`. It also checks that a transitive dependency on
`sorryAx` fails by default. For inspection alone, `--inspect` retains flagged
declarations with status `unproved` or `unverified`. Clean declarations have
status `unchecked`. Extraction never establishes a verified proof.

## Trust boundary

Both compilation and loading extensions can execute code. The wrapper uses an
empty home, isolated network, read-only system files, toolchain and source,
and ephemeral build storage. Never run the internal Lean entry directly on
untrusted modules. No automatic download or unsandboxed fallback occurs.
Treat the output as untrusted data, even after structural validation.
The extractor accepts one regular file up to 2 MiB and at most 256 declarations.
It limits expressions to depth 64, captures up to 2 MiB, and stops after 60 seconds.
The ordinary TypeScript tests need only the checked-in JSON.

## Scope

Schema 1 stores the producer version separately. Binder IDs are unique within
one extraction. Applications headed by constants retain every argument,
its implicit flag, the inferred argument type texts and the result type text.
The type and equations are expression trees. Sorts and unsupported forms such
as higher-order applications carry explicit printed text. Positions use Lean's
one-based lines and zero-based columns. Partial and opaque declarations have
no executable equations. This first version uses core-only standalone modules
with ASCII module names. Separate opt-in jobs exercise a
[pinned Lean 4.33.1 project](../quantum/README.md) and a
[Mathlib polynomial probe](../mathlib-spike/README.md). The older
compiler regenerated three core records. Their structured content
matches after trimming trailing whitespace in two doc comments. These
specific experiments do not enable arbitrary project loading in the API.

## Review a guarded rule

Run `node lean/tools/Extract/check-rule.mjs` after the workspace build.
The example selects the compiled `LeanTranslation.natSwap` theorem and
passes a single callback to `simplify`. The callback changes `1 + 2` to
`2 + 1`. Its strict ordering hypothesis prevents a second swap. A symbolic
sum, unsafe integer or inexact intermediate stays unchanged.

`reviewNatRule` in [rewrite.mjs](rewrite.mjs) accepts only commutation of
two Nat variables under a strict ordering, with standard addition or
multiplication. It checks the operation, instance, argument order and
hypothesis before creating a callback. It returns provenance and property
test source for inspection. It never runs that source or registers any
rule. The declaration status remains unchecked. Review the theorem and
its intended arithmetic domain before passing the callback to simplify.

## Statement review

The requester [approved all 30 golden statements](https://github.com/danielsimonjr/MathTS/issues/3047#issuecomment-8099309438).
The review compared the source, Markdown, notes, ordered hypothesis IDs,
LaTeX and MathML. It applies to the recorded golden file, not to arbitrary
imports or proof status. The [English comparison](../quantum/english-comparison.md)
documents additional gaps in the rendering of upstream statements.

For compound, fixed-width and structured data, use the separate
[type and guard review tool](type-map.md). Its output describes the
data boundary. An opaque declaration does not supply an implementation.
