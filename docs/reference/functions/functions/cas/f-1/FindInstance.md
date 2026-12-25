# FindInstance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-solve/parametric-system-solve.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-solve/parametric-system-solve.ts)

**Surfaces:** functions export

**Usage**

```ts
FindInstance(exprOrSystem: string | readonly string[], vars: string | readonly string[], domain?: InstanceDomain, count = 1): Array<Record<string, number | Complex | boolean>>
```

**See Also:** [`NSolveValues`](../n-o/NSolveValues.md) · [`Solve`](../s-1/Solve.md) · [`SolveValues`](../s-1/SolveValues.md)
<!-- END GENERATED -->

Concrete satisfying instances of a constraint system.

## Details

- `FindInstance(exprOrSystem, vars, domain?, count?)` returns up to `count` satisfying assignments, one record of values per instance.
- The domain is `'Reals'` (default), `'Integers'`, `'Complexes'`, `'Booleans'`, `'PositiveReals'`, or a domain object such as `Integers`. Over `Booleans` the truth table is enumerated exactly (at most 16 variables).
- Each entry of `exprOrSystem` is a constraint string that may combine `&&` and `||` branches.
- `count` must be a non-negative integer (default 1); 0 gives an empty list.

## Examples

### Basic Examples

```ts
FindInstance(['x^2 = 4', 'x > 0'], 'x', 'Reals'); // => [{ x: 2 }]
FindInstance('x + y = 3', ['x', 'y'], 'Integers', 2); // => [{ x: 0, y: 3 }, { x: 1, y: 2 }]
```

## See Also

[`SolveValues`](../s-1/SolveValues.md), [`NSolveValues`](../n-o/NSolveValues.md), [`Exists`](../e/Exists.md).
