# bwperim

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/binary-tools.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/binary-tools.ts)

**Surfaces:** functions export

**Usage**

```ts
bwperim(bw: NDImage, conn: ImageConnectivity = 'minimal'): NDImage
```

**See Also:** [`bwpack`](bwpack.md) · [`bwulterode`](../b-2/bwulterode.md) · [`bwunpack`](../b-2/bwunpack.md)
<!-- END GENERATED -->

Perimeter pixels of a binary image (MATLAB `bwperim`).

## Details

- `bwperim(bw, conn?)` marks every true pixel with at least one false neighbor under `'minimal'` (default) or `'maximal'` connectivity; border pixels treat outside as false.

## Examples

### Basic Examples

A filled square keeps its frame.

```ts
bwperim([
  [1, 1, 1],
  [1, 1, 1],
  [1, 1, 1],
]); // => [[1,1,1],[1,0,1],[1,1,1]]
```

## See Also

[`bwulterode`](../b-2/bwulterode.md) runs the distance transform inside objects.
