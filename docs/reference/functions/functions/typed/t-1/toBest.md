# toBest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/unit.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/unit.ts)

**Surfaces:** functions export

**Usage**

```ts
toBest(...args: unknown[]): UnitInstance
```

**See Also:** [`to`](to.md)
<!-- END GENERATED -->

Pick the unit (with SI prefix) whose magnitude sits closest to 1.

## Details

- [`value`](../../../core/types/t-v/value.md) — A `Unit` instance, or a `(value, notation)` pair.
- Arrays and matrices pick per element.

## Examples

### Basic Examples

```ts
toBest(to(1500, 'mm')).toString(); // => '1.5 m'
```

## See Also

[[`to`](to.md)](to.md) converts to an explicit target.
