# directedInfinity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/constants-and-symbols.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/constants-and-symbols.ts)

**Surfaces:** functions export

**Usage**

```ts
directedInfinity(direction?: number | Complex): DirectedInfinityValue
```

**See Also:** [`champernowneNumber`](champernowneNumber.md)
<!-- END GENERATED -->

Construct a directed infinity in the complex plane.

## Details

- `directedInfinity(direction)` normalizes a real or `Complex` direction to unit magnitude.
- With no argument or a zero direction, it returns `complexInfinity`, the undirected infinity.
- The result is frozen and exposes `direction`, `negate()`, `toNumber()`, and `toString()`.
- A direction with a `NaN` component throws `RangeError`.

## Examples

### Basic Examples

```ts
directedInfinity(5).toString(); // => 'Infinity'
directedInfinity(-3).toNumber(); // => -Infinity
```

### Scope

```ts
directedInfinity().toString(); // => 'ComplexInfinity'
```

### Properties and Relations

```ts
directedInfinity(new Complex(0, 4)).toString(); // => 'DirectedInfinity(i)'
```

## See Also

`complexInfinity`, `indeterminate`, and `undefinedValue`.
