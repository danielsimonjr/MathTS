/**
 * Wolfram Language list-processing and functional primitives (`#1613` / `FN-ARR-7`).
 *
 * Covers all 76 Mathematica / Wolfram Language list and array rows using camelCase
 * TypeScript names, 0-based indexing (with negative indices counting from the end),
 * predicate/RegExp/structural matchers, `assertAllocSize` DoS guards, and 100%
 * browser-safe in-memory operation.
 *
 * Name disambiguation preserving existing mathjs-compatible and core exports:
 * - `Range` -> `wolframRange` (preserves mathjs end-exclusive `range` and core `Range`)
 * - `Count` -> `countMatches` (preserves mathjs total element `count`)
 * - `Delete` -> `deleteAt` (avoids JavaScript reserved keyword `delete`)
 *
 * @packageDocumentation
 */

export {
  nothing,
  isNothing,
  splice,
  isSplice,
  upTo,
  isUpTo,
  threaded,
  isThreaded,
  list,
  exprHead,
  listLength as length,
  reap,
  sow,
  numericArray,
  isNumericArray,
  type NothingToken,
  type SpliceValue,
  type UpToSpec,
  type ThreadedValue,
  type NumericArrayCanonicalType,
  type NumericArrayType,
  type NumericArrayMethod,
  type NumericArrayBuffer,
  type NumericArrayObject,
  type WolframReapTagSpec,
} from './primitives.js';

export {
  wolframRange,
  subdivide,
  powerRange,
  coordinateBoundsArray,
  coordinateBoundingBoxArray,
  type WolframIntoSpec,
  type WolframAxisStep,
  type WolframCoordinateStep,
} from './ranges.js';

export {
  first,
  listLast as last,
  listAppend,
  appendTo,
  prepend,
  prependTo,
  listInsert,
  deleteAt,
  extract,
  replacePart,
  flattenAt,
  catenate,
  riffle,
  type WolframReplaceRule,
  type WolframRiffleOptions,
  type WolframRiffleSpec,
} from './indexing.js';

export {
  listPartition,
  takeDrop,
  takeList,
  takeWhile,
  lengthWhile,
  listSplit,
  splitBy,
  subsequences,
  type WolframPartitionOptions,
  type WolframTakeSpec,
  type WolframTakeDropSpec,
  type WolframSubsequenceSpec,
} from './slicing.js';

export {
  listGather as gather,
  gatherBy,
  groupBy,
  deleteDuplicatesBy,
  listDeleteElements,
  sequenceReplace,
  sequenceSplit,
  type WolframSequencePattern,
  type WolframSequenceReplacement,
  type WolframSequenceRule,
} from './grouping.js';

export {
  countMatches,
  cases,
  deleteCases,
  firstCase,
  position,
  firstPosition,
  positionIndex,
  positionLargest,
  positionSmallest,
  selectFirst,
} from './searching.js';

export {
  blank,
  blankSequence,
  blankNullSequence,
  isPatternWildcard,
  memberQ,
  noneMatch,
  replaceList,
  type ListPattern,
  type PatternBindings,
  type PatternRule,
  type PatternWildcard,
  type WildcardTest,
} from './pattern-matching.js';

export {
  subsetCases,
  subsetCount,
  subsetPosition,
  subsetReplace,
  type SubsetSearchOptions,
} from './subset-patterns.js';

export {
  reverseSort,
  reverseSortBy,
  numericalSort,
  alphabeticSort,
  lexicographicSort,
  characters,
  characterRange,
  findList,
  readList,
  type WolframFindListOptions,
  type WolframReadListScalarType,
  type WolframReadListType,
} from './sorting-text.js';

export {
  fold as listFold,
  foldList,
  nest,
  nestList,
  composeList,
  scan,
  mapApply,
  mapIndexed,
  mapAt,
  mapThread,
  thread,
  listElementwise as elementwise,
  blockMap,
  subsetMap,
} from './functional.js';

export type {
  WolframValueMatcher,
  WolframMatcher,
  WolframLevelSpec,
  ResolvedLevelRange,
  WolframPositionSpec,
  ParsedPositionSpec,
} from './helpers.js';
