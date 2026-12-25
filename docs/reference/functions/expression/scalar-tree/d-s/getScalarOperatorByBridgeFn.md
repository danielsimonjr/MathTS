# getScalarOperatorByBridgeFn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/scalar-tree/scalar-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/scalar-tree/scalar-operators.ts)

**Surfaces:** package root

**Usage**

```ts
getScalarOperatorByBridgeFn(fnName: string): ScalarOperatorSpec | undefined
```

**See Also:** [`getScalarBinaryOperator`](getScalarBinaryOperator.md) · [`getScalarNaryOperator`](getScalarNaryOperator.md) · [`getScalarOperator`](getScalarOperator.md) · [`getScalarUnaryOperator`](getScalarUnaryOperator.md) · [`hasScalarBinaryOperator`](hasScalarBinaryOperator.md) · [`hasScalarNaryOperator`](hasScalarNaryOperator.md) · [`hasScalarUnaryOperator`](hasScalarUnaryOperator.md)
<!-- END GENERATED -->

The scalar operator a bridge function name stands for.

## Details

- Bridge names are the function names an expression parse can produce: `'multiply'` resolves the `*` operator, `'ln'` the natural `log`, and the comparison names `'larger'`/`'largerEq'`/`'smaller'`/`'smallerEq'` map to `greater`/`greater_equal`/`less`/`less_equal`.
- A custom operator registered by [`defineScalarOperator`](defineScalarOperator.md) is also found by its name; a built-in name always wins because a custom name that matched a built-in would have been refused at registration.
- Returns `undefined` for a name no built-in bridge and no custom operator carries, and for a non-string input.

## Examples

### Basic Examples

```ts
getScalarOperatorByBridgeFn('multiply').name; // => '*'
getScalarOperatorByBridgeFn('ln').name; // => 'log'
getScalarOperatorByBridgeFn('larger').name; // => 'greater'
getScalarOperatorByBridgeFn('mod').name; // => 'mod'
getScalarOperatorByBridgeFn('no-such'); // => undefined
```

## See Also

[`getScalarOperator`](getScalarOperator.md) resolves by canonical operator name, [`hasScalarBinaryOperator`](hasScalarBinaryOperator.md) and the other `has*` guards test the same registry, and [`defineScalarOperator`](defineScalarOperator.md) registers the custom side.
