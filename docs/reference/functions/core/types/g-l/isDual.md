# isDual

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/dual/dual.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/dual/dual.ts)

**Surfaces:** package root

**Usage**

```ts
isDual(x: unknown): x is Dual
```

<!-- END GENERATED -->

Test whether a value is a forward-mode `Dual` number.

## Details

- `isDual(x)` is an `instanceof` test first and reads a prototype brand second, so a `Dual` of a second copy of the package answers true as well.
- Plain numbers answer false.

## Examples

### Basic Examples

```ts
isDual(Dual.variable(2, 1)); // => true
isDual(1); // => false
```

## See Also

.
