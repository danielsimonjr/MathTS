# sympref

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/sym-preference-access.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/sym-preference-access.ts)

**Surfaces:** functions export

**Usage**

```ts
sympref(): SymPreferences
sympref(name: 'default'): SymPreferences
sympref<K extends SymPreferenceName>(name: K): SymPreferences[K]
sympref<K extends SymPreferenceName>(name: K, value: SymPreferences[K] | 'default'): SymPreferences[K]
sympref(values: Partial<SymPreferences>): SymPreferences
sympref(name?: SymPreferenceName | 'default' | Partial<SymPreferences>, value?: unknown): SymPreferences | SymPreferences[SymPreferenceName]
```

<!-- END GENERATED -->

The preferences of the symbolic functions.

## Details

- `sympref(name, value?)` reads a preference with the name alone, and changes one with a value; it returns the previous value of a change and the current value of a read. `'default'` resets.
- `FourierParameters` `[c, s]` sets the convention of `symbolicFourier` and `ifourier` and must hold no zero; `HeavisideAtOrigin` is the value of `heaviside(0)` in the symbolic transforms, sums and recurrences; `FloatingPointOutput` and `PolynomialDisplayStyle` change the text of `SymExpr.toString()`, not its `expr`.
- Unknown names give a RangeError; a change holds for the process, so reset it when a test or an example is done.

## Examples

### Basic Examples

```ts
sympref('PolynomialDisplayStyle', 'ascend'); // => 'default'
sympref('PolynomialDisplayStyle'); // => 'ascend'
sympref('PolynomialDisplayStyle', 'default'); // => 'ascend'
sympref('PolynomialDisplayStyle'); // => 'default'
```

### See Also

`[ifourier](../i-1/ifourier.md)`, `[symbolicFourier](../s-3/symbolicFourier.md)`, `[ilaplace](../i-1/ilaplace.md)`
