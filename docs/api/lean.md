# Lean integration

**Live extraction compiles and runs outside code.** Only grant consent for
reviewed sources in an isolated environment. The private
[0.1.x function reference](../reference/lean.md) identifies which calls
remain compatible across patch releases.

## Export an expression

The browser entry accepts an already parsed MathTS tree. Select a carrier
(`Rat`, `Int` or `CommRing`) and choose `exact` or `reject` for decimals.

```ts
import { parse } from '@danielsimonjr/mathts-functions';
import { toLeanTerm, toLeanDefinition } from '@danielsimonjr/mathts-lean';

const term = toLeanTerm(parse('x/2'), { type: 'Rat', decimals: 'exact' });
const definition = toLeanDefinition(parse('f(x)=x^2'), {
  type: 'Int',
  decimals: 'reject',
});
```

Both results include generated Lean source in `term`, the variable mapping
in `variables` and required nonzero conditions in `nonzero`. A definition
also includes the function mapping in `fn`. Retain the conditions when making
a claim. The caller must discharge them separately. Unsupported operations throw.

The Node-only entry `@danielsimonjr/mathts-lean/node` exports
`runLake(project, args)` for trusted local projects. This executes code.
Read the [setup instructions](../../lean/README.md) before use.

Exact decimals use the shortest decimal spelling of the stored number. The
parser may already have rounded two distinct input literals to one value.
Unsafe integer numbers are rejected. Use an exact bigint constant for a
larger integer. Division and negative literal powers require Rat. Generic
definitions bind a type R with a Lean.Grind.CommRing instance.

## Generate and check an identity

The pure entry runs in a browser. It generates a theorem over rational arithmetic.
A factorization certificate compares values. It says nothing about irreducibility.

```ts
import { leanCertificate } from '@danielsimonjr/mathts-lean';

const proposal = leanCertificate('factor', 'x^4 - 1');
console.log(proposal.result, proposal.source);
```

For this input the current factorization is `(x - 1)*(x + 1)*(x^2 + 1)`.
The theorem uses a rational variable for `x` and has no side conditions.
Its conclusion says the difference between these two expressions is zero.

To verify the result on Linux, set `LEAN_SYSROOT` to an unpacked Lean 4.37.1
toolchain and install bubblewrap. The Node checker rebuilds the claim before
replay and returns the verified statement with its assumptions.

```ts
import { checkLean } from '@danielsimonjr/mathts-lean/node';

const report = await checkLean(proposal);
if (report.status === 'proved') console.log(report.statement, report.hypotheses);
```

## Read a declaration

**Extraction compiles and executes outside code.** Use a reviewed source
directory and a machine that supports process and network isolation. This
example reads a repository fixture from the checkout root.

```ts
import { extractLean } from '@danielsimonjr/mathts-lean/node';
import { readLean } from '@danielsimonjr/mathts-lean';

const name = 'LeanTranslation.natSub';
const data = await extractLean({
  source: 'lean/tools/Extract/fixtures',
  module: 'TranslationFixture',
  decl: name,
  allowExternalCode: true,
});
const library = readLean(JSON.stringify(data), {
  repository: 'https://github.com/danielsimonjr/MathTS',
  commit: 'working tree',
  license: 'MIT',
});
console.log(library.toText(name));
console.log(library.toTypeScript(name));
```

Reading a saved extraction needs no compiler. Translation requires provenance
and returns text for review. Do not execute unreviewed generated code.

For a compiler-free version of this example, run the following from the
repository root after building the workspace. The fixture contains the same
definition. In the rendered equation, `∸` denotes natural subtraction, so
subtracting 5 from 2 gives 0.

```ts
import { readFileSync } from 'node:fs';
import { readLean } from '@danielsimonjr/mathts-lean';

const json = readFileSync('lean/tests/fixtures/lean-translation.json', 'utf8');
const saved = readLean(json);
console.log(saved.names.includes('LeanTranslation.natSub')); // true
console.log(saved.toText('LeanTranslation.natSub'));
```

## Workbook commands

With the optional private Lean peer available, `mtsw export --format lean book.mtsw`
writes unchecked source for supported identities. Export is static with or
without `--no-run`. Inspect skipped and unsupported cells before using the
output. `mtsw prove book.mtsw` submits the identity batch to the isolated
checker and reports success only if the batch passes. Non-identity cells are
skipped. A successful batch does not verify the rest of the workbook.
