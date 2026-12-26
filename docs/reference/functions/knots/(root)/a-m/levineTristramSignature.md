# levineTristramSignature

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/seifert.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/seifert.ts)

**Surfaces:** package root

**Usage**

```ts
levineTristramSignature(strands: number, word: readonly number[], order: number, power?: number): number
```

**See Also:** [`seifertMatrix`](../p-w/seifertMatrix.md)
<!-- END GENERATED -->

Compute the Levine–Tristram signature of a braid closure at a root of unity.

## Details

The root is exp(2πi power/order) with power defaulting to one. The Hermitian form is evaluated exactly over a cyclotomic field. Zero eigenvalues do not contribute. The limits are order 32 and 16 Seifert generators.

## Examples

### Basic Examples

```ts
const word = [1, 1, 1];
levineTristramSignature(2, word, 2); // => -2
levineTristramSignature(2, word, 6); // => -1
levineTristramSignature(2, word, 7); // => 0
```

### Properties and Relations

At minus one the result agrees with the ordinary signature computed by the Goeritz form.

```ts
const w = [-1, -1, -1];
const s = linkSignature(braidClosure(2, w));
levineTristramSignature(2, w, 2) === s; // => true
```
