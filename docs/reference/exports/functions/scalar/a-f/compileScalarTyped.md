# compileScalarTyped

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/typed-values/scalar-type-spec.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/typed-values/scalar-type-spec.ts)

**Surfaces:** functions export

**Usage**

```ts
compileScalarTyped<T>(node: ScalarNode, options: CompileScalarTypedOptions<T>): CompiledTypedScalar<T>
```

**See Also:** [`complexScalarType`](complexScalarType.md)
<!-- END GENERATED -->

Compiles a `ScalarNode` over an element type other than plain numbers.

## Details

- `options.type` is a `ScalarTypeSpec` (the built-in [`complexScalarType`](complexScalarType.md), or a custom `new ScalarTypeSpec({...})`); `options.variables` names the columns; `constants` are fixed typed values.
- The tape dispatches each operator through the spec's operator table, so a tree over complex numbers, integers modulo a base or any other closed set evaluates exactly against that algebra rather than IEEE floats.
- `evaluate(columns)` returns a batch result whose `values` hold elements of the spec's type — a `Complex` square of the imaginary unit evaluates to `-4 + 0i`.
- A non-`ScalarTypeSpec` `type` throws `TypeError: compileScalarTyped: type must be a ScalarTypeSpec`.

## Examples

### Basic Examples

```ts
const x = scalar.symbol('x');
const sq = compileScalarTyped(scalar.op('*', [x, x]), {
  type: complexScalarType(),
  variables: ['x'],
});
const v = sq.evaluate([[new Complex(0, 2)]]).values[0];
[v.re, v.im]; // => [-4, 0]
```

## See Also

[`complexScalarType`](complexScalarType.md) for the built-in element type, and [`compileScalar`](compileScalar.md) for plain floats.
