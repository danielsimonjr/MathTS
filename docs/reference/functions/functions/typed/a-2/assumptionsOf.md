# assumptionsOf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/assumptions-store.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/assumptions-store.ts)

**Surfaces:** functions export

**Usage**

```ts
assumptionsOf(target: string, local?: AssumptionInput): Set<string>
```

**See Also:** [`withAssumptions`](../w-z/withAssumptions.md)
<!-- END GENERATED -->

Effective assumed properties of a variable, function, or function application, with the implications expanded.

## Details

- `target` — Variable name, function name, or function application string such as `'f(x)'`.
- The result is a `Set` of property names. Implications are expanded: assuming `positive` also reports `real`, `nonnegative`, and [`nonzero`](../n-1/nonzero.md).
- For a function application such as `'f(x)'`, the assumptions on the function head `f` and on the exact call both apply; the head inherits.
- `local` — Local assumptions layered over the global store. Local sign properties replace global sign properties rather than mixing with them.

## Examples

### Basic Examples

```ts
assumptionsOf('x', { x: 'positive' }).has('positive'); // => true
assumptionsOf('x', { x: 'positive' }).has('real'); // => true
assumptionsOf('f(x)', { f: 'positive' }).has('positive'); // => true
assumptionsOf('x', { x: ['positive', 'integer'] }).has('integer'); // => true
```

## See Also

[`withAssumptions`](../w-z/withAssumptions.md), [`casSimplify`](../../cas/c-1/casSimplify.md) in code style, [`fullSimplify`](../f-2/fullSimplify.md) in code style.
