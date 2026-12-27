# integerConstraint

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/mathprog/integer-constraint.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/mathprog/integer-constraint.ts)

**Surfaces:** functions export

**Usage**

```ts
integerConstraint(fields: IntegerConstraintFields = {}): IntegerConstraint
```

<!-- END GENERATED -->

Semicontinuous and semi-integer variable constraints (MATLAB `integerConstraint`).

## Details

- `integerConstraint(fields)` packages zero-based index lists — `integer`, `semiContinuous`, `semiInteger` — into the object the `intcon` argument of `intlinprog` accepts beyond a plain index list.
- A semicontinuous variable is either `0` or inside its bounds; a semi-integer one either `0` or an integer inside them; an index in two lists throws.

## Examples

### Basic Examples

A variable that is either `0` or between `2` and `5`:

```ts
intlinprog([1], integerConstraint({ semiContinuous: [0] }), {
  A: [[-1]],
  b: [-1],
  lb: [2],
  ub: [5],
}).x; // => [2]
```

## See Also

[`intlinprog`](intlinprog.md) consumes the object, and [`milp`](../m/milp.md) shares the mixed-integer engine.
