# Lean integration (private preview)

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

The proposed compatibility surface covers integer-literal polynomial identities
(`factor` and `expand`) and schema-v1 statement reading. Translation, other
certificate families and workbook commands remain experimental. The package
is private and excluded from the published-package export lock. The Node
subpath is excluded from browser consumers. Publication and a stable semver
commitment remain separate release decisions.
