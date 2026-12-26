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
