/**
 * Sorting, searching, partitioning, unique extraction, membership testing,
 * and set operations matching NumPy 2.5.5, MATLAB R2026b, and PTC Mathcad Prime 12 (`#1610`).
 *
 * Existing mathjs-compatible exports (`sort`, `intersect`, `partitionSelect`,
 * `setUnion`, `setIntersect`, `setDifference`, `setSymDifference`, `setDistinct`,
 * `setMultiplicity`, `setIsSubset`, `setDisjoint`, `setPowerset`, `setCartesian`)
 * remain completely unchanged.
 *
 * @packageDocumentation
 */

export {
  sortArray,
  argsortArray as argsort,
  searchsortedArray as searchsorted,
  lexsort,
  partitionArray as partition,
  argpartitionArray as argpartition,
  type ArraySortKind,
  type ArraySortDirection,
  type MissingPlacement,
  type ArraySortOptions,
  type SortArrayResult,
  type ArraySearchSortedSide,
  type ArraySearchSortedOptions,
  type LexsortOptions,
  type ArrayPartitionOptions,
} from './sort.js';

export {
  unique,
  uniqueAll,
  uniqueCounts,
  uniqueInverse,
  uniqueValues,
  uniquetol,
  type UniqueSetOrder,
  type UniqueOccurrence,
  type UniqueOptions,
  type UniqueResult,
  type UniqueAllResult,
  type UniqueCountsResult,
  type UniqueInverseResult,
  type UniquetolOptions,
  type UniquetolResult,
} from './unique.js';

export {
  isin,
  ismember,
  ismembertol,
  intersect1d,
  intersectSet,
  union1d,
  union,
  setdiff,
  setxor,
  type IsinOptions,
  type IsmemberOptions,
  type IsmemberResult,
  type IsmembertolOptions,
  type IsmembertolResult,
  type Intersect1dOptions,
  type Intersect1dResult,
  type MatlabSetOptions,
  type MatlabSetDiffResult,
  type MatlabSetBinaryResult,
} from './sets.js';

export {
  issorted,
  issortedrows,
  sortrows,
  csort,
  rsort,
  order,
  reverse,
  type IssortedDirection,
  type IssortedOptions,
  type SortrowsOptions,
  type SortrowsResult,
  type IssortedrowsOptions,
  type MathcadIndexOptions,
  type ReverseOptions,
} from './rows-mathcad.js';

export type { SortableInput, SortableOrScalarInput } from './helpers.js';
