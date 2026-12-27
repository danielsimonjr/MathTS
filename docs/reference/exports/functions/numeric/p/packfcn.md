# packfcn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/global-search/surrogate-search.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/global-search/surrogate-search.ts)

**Surfaces:** functions export

**Usage**

```ts
packfcn(obj: (x: number[]) => number, nonlcon: (x: number[]) => { c?: number[]; ceq?: number[] } | number[]): (x: number[]) => Required<PackedValue>
```

**See Also:** [`surrogateopt`](../s-3/surrogateopt.md)
<!-- END GENERATED -->

Pack objective and nonlinear constraints into one function (MATLAB `packfcn`).

## Details

- `packfcn(obj, nonlcon)` merges the objective and the nonlinear constraint function into one callable that returns `{ Fval, Ineq }` — the shape `surrogateopt` consumes; `nonlcon` returns `{ c }` (feasibility at `c <= 0`) or the plain array.
- A `nonlcon` returning equality constraints throws when the packed form cannot hold them.
- An objective of value `undefined` marks a pure feasibility call.

## Examples

### Basic Examples

```ts
const f = packfcn(
  (x) => x[0] ** 2,
  (x) => ({ c: [1 - x[0]] })
);
f([3]); // => { Fval: 9, Ineq: [-2] }
```

## See Also

[`surrogateopt`](../s-3/surrogateopt.md) consumes the packed callback, and [`fmincon`](../f-2/fmincon.md) keeps the two functions separate.
