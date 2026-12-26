# ctranspose

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/aliases.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/aliases.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
ctranspose(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
ctranspose(...args: unknown[]): unknown
```

**See Also:** [`cumsum`](cumsum.md)
<!-- END GENERATED -->

Transpose of a matrix with the entries conjugated (the conjugate transpose).

## Details

- Real matrices transpose plainly, and a `Complex` entry appears as its conjugate, so `ctranspose([[complex(1, 2)]])` is the row `1 - 2i`.
- A matrix input returns the transposed matrix in the storage of its input; an array input returns an array.
- The factory layer binds this as the `ctranspose` step of the decompositions that need the adjoint.

## Examples

### Basic Examples

```ts
ctranspose([
  [1, 2],
  [3, 4],
]); // => [[1,3],[2,4]]
ctranspose([[complex(1, 2)]]).toString(); // => "1 - 2i"
```

## See Also

The pointwise conjugation behind this function is [`conj`](../../typed/c-3/conj.md), and the plain transpose without conjugation is [`transpose`](../../../arithmetic/arith-dispatch/t-v/transpose.md); both live in the typed dispatch layer.
