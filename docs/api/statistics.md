# @danielsimonjr/mathts-statistics API Reference

Import descriptive statistics, probability distributions, inference, sampling, selection and native reduction kernels from the package root. Migrate imports from the former `./kernels` subpath by removing that suffix. The exported names are unchanged.

## Installation

```bash
npm install @danielsimonjr/mathts-statistics
```

```ts
import { mean, weightedMean, RankedMax } from '@danielsimonjr/mathts-statistics';

mean([1, 2, 3]); // 2
weightedMean([10, 20], [1, 3]); // 17.5
RankedMax([3, 1, 4], 2); // 3
```

## Exports

The [public API index](./API.md#danielsimonjrmathts-statistics) lists the statistics operations and links to individual reference pages. Native helpers such as `countNumberLeaves`, `quantileOfSorted` and `partitionSelectInPlace` share that entry. Factory users can also import `createMean`, `createCorr` and `createSelectedCorr` from the root.

## Package integration

The package depends on arithmetic, core, geometry, matrix and parallel. Standalone imports use JavaScript fallbacks. Importing the functions package registers optional acceleration and binds the sampling factories to its configuration. Reapplying a process seed restarts the sequence. A scoped seed leaves the process sequence untouched.

The `./internal` entry provides mathjs-compatible bindings. The `./internal/analysis` entry shares implementations with other MathTS packages. Both are internal integration points.

## See also

- [Package README](../../statistics/README.md)
- [API index](./README.md)
