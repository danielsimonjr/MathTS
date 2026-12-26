# weylElement

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-lie`](https://github.com/danielsimonjr/MathTS/blob/main/lie/README.md)

**Source:** [`lie/src/roots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/lie/src/roots.ts)

**Surfaces:** package root

**Usage**

```ts
weylElement(type: string, word: Weight | 'longest'): WeylElement
```

**See Also:** [`cartanData`](cartanData.md) · [`weylOrbit`](weylOrbit.md)
<!-- END GENERATED -->

Compute a Weyl group element and a reduced expression for it.

## Details

Simple reflections have one-based indices. The rightmost acts first. Columns of the returned matrix express images of simple roots in the simple-root basis. The special word `longest` reverses the positive system.

## Examples

### Basic Examples

```ts
weylElement('A1', [1]).matrix; // => [[-1]]
weylElement('A2', [1, 2, 1, 2]).length; // => 2
```

### Properties and Relations

The length of the longest element equals the number of positive roots.

```ts
weylElement('E8', 'longest').length; // => 120
```
