# FunctionRange

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/domain-and-range/function-domain.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/domain-and-range/function-domain.ts)

**Surfaces:** functions export

**Usage**

```ts
FunctionRange(f: SymInput | readonly [f: SymInput, condition: string], variable: string, y = 'y'): string
```

**See Also:** [`FunctionDomain`](FunctionDomain.md)
<!-- END GENERATED -->

The set of values of a real function, as a condition.

## Details

- `FunctionRange(f, x, y)` returns a condition on `y` that describes the set of real values of the function.
- The condition is solved into interval form where possible; parameters count as positive where they must.
- Throws a RangeError when the range is not decided.

## Examples

### Basic Examples

```ts
FunctionRange('x^2', 'x', 'y'); // => 'y >= 0'
FunctionRange('sin(x)', 'x', 'y'); // => '-1 <= y && y <= 1'
```

## See Also

[`FunctionDomain`](FunctionDomain.md), [`globalMinima`](../g-h/globalMinima.md), [`globalMaxima`](../g-h/globalMaxima.md).
