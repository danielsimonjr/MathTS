# reduceBraidWord

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/diagram.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/diagram.ts)

**Surfaces:** package root

**Usage**

```ts
reduceBraidWord(strands: number, word: readonly number[]): number[]
```

**See Also:** [`analyzeDiagram`](../a-m/analyzeDiagram.md) · [`braidClosure`](../a-m/braidClosure.md) · [`connectedSum`](../a-m/connectedSum.md) · [`linkingNumber`](../a-m/linkingNumber.md) · [`mirrorDiagram`](../a-m/mirrorDiagram.md) · [`torusLink`](torusLink.md) · [`writhe`](writhe.md)
<!-- END GENERATED -->

Cancel adjacent inverse letters in a braid word.

## Details

Give the strand count and the signed one-based adjacent generators. The output retains the order of surviving letters. The computation uses only free cancellation and can leave a nonempty word representing the identity.

## Examples

### Basic Examples

```ts
reduceBraidWord(3, [1, 2, -2, -1, 2]); // => [2]
```

### Properties and Relations

A braid relation can equate different freely reduced words.

```ts
reduceBraidWord(3, [1, 2, 1, -2, -1, -2]); // => [1, 2, 1, -2, -1, -2]
```
