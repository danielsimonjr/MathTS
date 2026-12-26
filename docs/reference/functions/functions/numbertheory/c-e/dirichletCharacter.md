# dirichletCharacter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/dirichlet.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/dirichlet.ts)

**Surfaces:** functions export

**Usage**

```ts
dirichletCharacter(k: number, j: number, n: number | bigint): Complex
```

**See Also:** [`dirichletL`](dirichletL.md)
<!-- END GENERATED -->

Evaluate a Dirichlet character chi_{k,j}(n) as an exact complex root of unity.

## Details

- `dirichletCharacter(k, j, n)` returns the value of the `j`-th Dirichlet character modulo `k`; `j` ranges from 1 to `eulerPhi(k)`.
- `j = 1` is the principal character: 1 for `gcd(n, k) = 1` and 0 otherwise.
- In general it returns 0 when `gcd(n, k) > 1` and a root of unity otherwise, with `1, -1, i, -i` snapped to exact complex components.

## Examples

### Basic Examples

```ts
dirichletCharacter(4, 2, 3).re; // => -1
dirichletCharacter(5, 2, 2).im; // => 1
```

### Scope

```ts
dirichletCharacter(5, 2, 5).re; // => 0
dirichletCharacter(5, 3, 4).re; // => 1
```

## See Also

[`dirichletL`](dirichletL.md) for the associated L-function, [`eulerPhi`](../../typed/e-1/eulerPhi.md) for the number of characters, and [`primitiveRoot`](../p-q/primitiveRoot.md) for the cyclic structure used by the characters.
