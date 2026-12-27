# MathTS API Reference

Start with the [public API index](./API.md) to look up an export by package.
Each listed name links to its description, import and available usage information.
The [searchable function reference](https://danielsimonjr.com/MathTS/) uses the same
listings, including the documented worker helpers. The [package guides](https://danielsimonjr.com/MathTS/api/)
cover installation and package-specific usage.

## Updating the reference

After building the packages, run `bun run docs:api-index` to refresh the index and
the [package-specific export pages](../reference/exports/). These pages cover constants,
classes, compatibility wrappers and other exports without a matching
[function page](../reference/functions/). Descriptions come from package help and the
[export descriptions](../../tools/function-pages/export-descriptions.json).
Run `bun run docs:api-index:check` to check for missing or stale sources and
`bun run docs:site` to build the website.

## Packages

| Package                                        | Description                                         | Documentation                             |
| ---------------------------------------------- | --------------------------------------------------- | ----------------------------------------- |
| `@danielsimonjr/mathts-core`                   | Core types: Complex, Fraction, BigNumber            | [API Reference](./core.md)                |
| `@danielsimonjr/mathts-cas`                    | Computer algebra, calculus and equation solving     | [API Reference](./cas.md)                 |
| `@danielsimonjr/mathts-functions`              | Mathematical functions with typed dispatch          | [API Reference](./functions.md)           |
| `@danielsimonjr/mathts-matrix`                 | Dense and sparse matrices                           | [API Reference](./matrix.md)              |
| `@danielsimonjr/mathts-gpu`                    | Shared WebGPU foundation (no domain kernels)        | [API Reference](./gpu.md)                 |
| `@danielsimonjr/mathts-tensor`                 | Rank-N dense tensors with einsum/contraction        | [API Reference](./tensor.md)              |
| `@danielsimonjr/mathts-autograd`               | Forward- and reverse-mode automatic differentiation | [API Reference](./autograd.md)            |
| `@danielsimonjr/mathts-parallel`               | Parallel execution via ComputePool                  | [API Reference](./parallel.md)            |
| `@danielsimonjr/mathts-expression`             | Expression parser, AST, compile/evaluate            | [API Reference](./expression.md)          |
| `@danielsimonjr/mathts-workbook`               | `.mtsw` reactive notebook runtime + `mtsw` CLI      | [API Reference](./workbook.md)            |
| `@danielsimonjr/mathts-plot`                   | Headless SVG/TikZ 2D/3D plotting                    | [API Reference](./plot.md)                |
| `@danielsimonjr/mathts-compat`                 | mathjs compatibility layer                          | [API Reference](./compat.md)              |
| `@danielsimonjr/mathts-typed-function`         | typed-function helpers for runtime dispatch         | [API Reference](./typed-function.md)      |
| `@danielsimonjr/mathts-parallel` (worker pool) | MathWorkerPool and worker helpers                   | [API Reference](./parallel-workerpool.md) |
| `@danielsimonjr/mathts-wasm`                   | AssemblyScript WASM backend                         | [API Reference](./wasm.md)                |
| `@danielsimonjr/mathts-topology`               | Finite complexes, homology and persistence          | [API Reference](./topology.md)            |
| `@danielsimonjr/mathts-lie`                    | Root systems and exact Lie characters               | [API Reference](./lie.md)                 |
| `@danielsimonjr/mathts-knots`                  | Oriented diagrams and link polynomials              | [API Reference](./knots.md)               |
| `@danielsimonjr/mathts-fusion`                 | Fusion rings, modular data and invariants           | [API Reference](./fusion.md)              |
| `@danielsimonjr/mathts-algebra`                | Exact algebra, tableaux, groups and posets          | [API Reference](./algebra.md)             |
| `@danielsimonjr/mathts-arithmetic`             | Typed arithmetic functions                          | [API Reference](./arithmetic.md)          |
| `@danielsimonjr/mathts-trigonometry`           | Typed trigonometric functions                       | [API Reference](./trigonometry.md)        |
| `@danielsimonjr/mathts-geometry`               | Geometry, spatial queries and transforms            | [API Reference](./geometry.md)            |
| `@danielsimonjr/mathts-statistics`             | Statistics: reductions, distributions, inference    | [API Reference](./statistics.md)          |
| `@danielsimonjr/mathts-numbers`                | Numeric types and BigNumber kernels                 | [API Reference](./numbers.md)             |
| `@danielsimonjr/mathts-parser`                 | Focused re-export of the expression parser          | [API Reference](./parser.md)              |
| `@danielsimonjr/mathts-ast`                    | Focused re-export of the AST node constructors      | [API Reference](./ast.md)                 |
| `@danielsimonjr/mathts-evaluator`              | Focused re-export of compile and evaluate           | [API Reference](./evaluator.md)           |
| `@danielsimonjr/mathts-linalg`                 | Focused re-export of linear-algebra decompositions  | [API Reference](./linalg.md)              |
| `@danielsimonjr/mathts-signal`                 | Signal processing, filters, transforms and wavelets | [API Reference](./signal.md)              |
| `@danielsimonjr/mathts-image`                  | Image processing, morphology and transforms         | [API Reference](./image.md)               |
| `@danielsimonjr/mathts-units`                  | Focused re-export of units and dimensional analysis | [API Reference](./units.md)               |

## Quick Reference

### Installation

```bash
# For mathjs users (easiest migration)
npm install @danielsimonjr/mathts-compat

# For new projects (full control)
npm install @danielsimonjr/mathts-core @danielsimonjr/mathts-functions @danielsimonjr/mathts-matrix @danielsimonjr/mathts-parallel
```

### Import Patterns

```typescript
// mathjs-compatible
import { create, all } from '@danielsimonjr/mathts-compat';
const math = create(all);

// Native MathTS
import { Complex, Fraction, BigNumber } from '@danielsimonjr/mathts-core';
import { add, multiply, sin, cos } from '@danielsimonjr/mathts-functions';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import { computePool } from '@danielsimonjr/mathts-parallel';
```

### Type Overview

| Type           | Package                        | Description                  |
| -------------- | ------------------------------ | ---------------------------- |
| `Complex`      | `@danielsimonjr/mathts-core`   | Complex numbers (re + im\*i) |
| `Fraction`     | `@danielsimonjr/mathts-core`   | Exact rationals (bigint)     |
| `BigNumber`    | `@danielsimonjr/mathts-core`   | Arbitrary precision decimals |
| `DenseMatrix`  | `@danielsimonjr/mathts-matrix` | Row-major dense matrix       |
| `SparseMatrix` | `@danielsimonjr/mathts-matrix` | CSR sparse matrix            |

### Common Operations

```typescript
// Arithmetic (works with all numeric types)
add(a, b);
subtract(a, b);
multiply(a, b);
divide(a, b);
pow(base, exp);
sqrt(x);

// Trigonometry
(sin(x), cos(x), tan(x));
(asin(x), acos(x), atan(x));

// Statistics
(sum(arr), mean(arr), std(arr));
(min(arr), max(arr));

// Matrix
DenseMatrix.fromArray([
  [1, 2],
  [3, 4],
]);
DenseMatrix.identity(n);
matrix.multiply(other);
matrix.transpose();

// Parallel (for large data)
const { result: total } = await computePool.sum(data); // data: Float64Array
const { result: C } = await computePool.matmul(A, rows, cols, B, bCols);
```

## See Also

- [Migration Guide](../migration/guide.md) - Migrating from mathjs
- [API Differences](../migration/api-diff.md) - mathjs vs MathTS
- [README](../../README.md) - Getting started
