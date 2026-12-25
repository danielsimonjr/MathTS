# validateClosureSource

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/integration.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/integration.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
validateClosureSource(fnSource: string): void
```

**See Also:** [`gaussQuad`](../g/gaussQuad.md) · [`parallelGaussQuad`](../p-1/parallelGaussQuad.md) · [`parallelRomberg`](../p-1/parallelRomberg.md) · [`romberg`](../r-2/romberg.md) · [`simpson`](../s-2/simpson.md) · [`simpsonF64`](../s-2/simpsonF64.md) · [`trapz`](../t-1/trapz.md)
<!-- END GENERATED -->

Check a closure's source against the allow-list used before dispatching it to a worker.

## Details

- `fn` — Callable whose source string is inspected.
- `paramName` — Declared parameter name allowed in the body.
- Identifiers outside the numeric/Math allow-list (other than the parameter) trigger rejection, protecting worker capture failures.

## Examples

### Basic Examples

```ts
validateClosureSource('(x) => Math.sin(x)'); // => undefined
// validateClosureSource('(x) => helper(x)') throws for the unknown identifier.
```

## See Also

[`parallelGaussQuad`](../p-1/parallelGaussQuad.md) and [`parallelRomberg`](../p-1/parallelRomberg.md) apply this check.
