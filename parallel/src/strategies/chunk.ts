/**
 * Chunking Strategies for Parallel Operations
 *
 * Provides utilities for dividing large arrays into chunks
 * for parallel processing across multiple workers.
 *
 * @packageDocumentation
 */

/**
 * Result of a chunking operation
 */
export interface ChunkResult<T> {
  /** The chunked data */
  chunks: T[];
  /** Metadata about each chunk */
  chunkInfo: ChunkInfo[];
  /** Total number of elements */
  totalElements: number;
  /** Number of workers/chunks */
  numChunks: number;
}

/**
 * Information about a single chunk
 */
export interface ChunkInfo {
  /** Start index in the original array */
  startIndex: number;
  /** End index (exclusive) in the original array */
  endIndex: number;
  /** Length of this chunk */
  length: number;
  /** Chunk index */
  chunkIndex: number;
}

/**
 * Options for chunking operations
 */
export interface ChunkOptions {
  /** Minimum elements per chunk (default: 1000) */
  minChunkSize?: number;
  /** Maximum number of chunks (default: number of CPUs) */
  maxChunks?: number;
  /** Target chunk size (default: auto-calculated) */
  targetChunkSize?: number;
  /** Whether to balance chunk sizes evenly (default: true) */
  balanced?: boolean;
}

/**
 * Default chunking options
 */
const DEFAULT_CHUNK_OPTIONS: Required<ChunkOptions> = {
  minChunkSize: 1000,
  maxChunks: typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4,
  targetChunkSize: 0, // 0 = auto
  balanced: true,
};

/**
 * Plan contiguous index ranges for chunking without materializing slices.
 *
 * @param totalElements - Length of the source collection
 * @param options - Chunking options (balanced, min/max chunk counts, etc.)
 * @param unbalancedChunkMin - Minimum fixed chunk size in the unbalanced path
 *   (`Math.max(unbalancedChunkMin, ceil(n / numChunks))`). Pass `minChunkSize`
 *   for {@link chunkFloat64Array} and `0` for {@link chunkArray}.
 * @returns Metadata for each chunk; empty when `totalElements === 0`
 */
function planChunks(
  totalElements: number,
  options: ChunkOptions = {},
  unbalancedChunkMin: number = 0
): ChunkInfo[] {
  const { balanced } = normalizeChunkOptions(options);

  if (totalElements === 0) {
    return [];
  }

  const numChunks = calculateOptimalChunks(totalElements, options);

  if (numChunks <= 1) {
    return [
      {
        startIndex: 0,
        endIndex: totalElements,
        length: totalElements,
        chunkIndex: 0,
      },
    ];
  }

  const chunkInfo: ChunkInfo[] = [];

  if (balanced) {
    const baseChunkSize = Math.floor(totalElements / numChunks);
    const remainder = totalElements % numChunks;

    let currentIndex = 0;
    for (let i = 0; i < numChunks; i++) {
      const thisChunkSize = baseChunkSize + (i < remainder ? 1 : 0);
      const endIndex = currentIndex + thisChunkSize;

      chunkInfo.push({
        startIndex: currentIndex,
        endIndex,
        length: thisChunkSize,
        chunkIndex: i,
      });

      currentIndex = endIndex;
    }
  } else {
    const chunkSize = Math.max(unbalancedChunkMin, Math.ceil(totalElements / numChunks));

    let currentIndex = 0;
    let chunkIndex = 0;
    while (currentIndex < totalElements) {
      const endIndex = Math.min(currentIndex + chunkSize, totalElements);
      const thisChunkSize = endIndex - currentIndex;

      chunkInfo.push({
        startIndex: currentIndex,
        endIndex,
        length: thisChunkSize,
        chunkIndex,
      });

      currentIndex = endIndex;
      chunkIndex++;
    }
  }

  return chunkInfo;
}

/**
 * Merge chunk options with defaults and reject sizes that would stall or invert a chunk loop.
 *
 * @param options - Caller-supplied chunking options
 * @returns Options with every field filled in
 */
function normalizeChunkOptions(options: ChunkOptions): Required<ChunkOptions> {
  const merged = { ...DEFAULT_CHUNK_OPTIONS, ...options };
  if (!Number.isFinite(merged.minChunkSize) || merged.minChunkSize <= 0) {
    throw new RangeError(
      `minChunkSize must be a positive finite number (got ${merged.minChunkSize})`
    );
  }
  if (!Number.isInteger(merged.maxChunks) || merged.maxChunks < 1) {
    throw new RangeError(`maxChunks must be a positive integer (got ${merged.maxChunks})`);
  }
  if (!Number.isFinite(merged.targetChunkSize) || merged.targetChunkSize < 0) {
    throw new RangeError(
      `targetChunkSize must be a non-negative finite number (got ${merged.targetChunkSize})`
    );
  }
  return merged;
}

/**
 * Calculate optimal number of chunks for a given array size
 *
 * @param totalElements - Total number of elements
 * @param options - Chunking options
 * @returns Optimal number of chunks
 */
export function calculateOptimalChunks(totalElements: number, options: ChunkOptions = {}): number {
  const { minChunkSize, maxChunks, targetChunkSize } = normalizeChunkOptions(options);

  if (totalElements === 0) return 0;

  // If target chunk size is specified, use it
  if (targetChunkSize > 0) {
    return Math.min(maxChunks, Math.ceil(totalElements / targetChunkSize));
  }

  // Calculate based on min chunk size
  const maxPossibleChunks = Math.floor(totalElements / minChunkSize);
  return Math.max(1, Math.min(maxChunks, maxPossibleChunks));
}

/**
 * Split a sequence after {@link planChunks}.
 *
 * `chunkFloat64Array` passes the configured `minChunkSize` and materializes
 * with `subarray` (a view). `chunkArray` passes `0` and materializes with
 * `slice` (a copy). When the planned chunk count is 1, both return `whole`
 * itself. The view-versus-copy choice is the `materialize` callback, not a
 * boolean mode.
 */
function assembleChunks<T>(
  totalElements: number,
  options: ChunkOptions,
  minChunkSizeForPlan: number,
  whole: T,
  materialize: (start: number, end: number) => T
): ChunkResult<T> {
  if (totalElements === 0) {
    return {
      chunks: [],
      chunkInfo: [],
      totalElements: 0,
      numChunks: 0,
    };
  }

  // Identity shortcut keys off planned count, not materialized length: when
  // `calculateOptimalChunks` returns `> 1` the unbalanced path can still emit a
  // single range (minChunkSize >= n), and the Float64 path must return `whole`
  // rather than a subarray of it.
  const planned = calculateOptimalChunks(totalElements, options);
  const chunkInfo = planChunks(totalElements, options, minChunkSizeForPlan);

  if (planned <= 1) {
    return {
      chunks: [whole],
      chunkInfo,
      totalElements,
      numChunks: 1,
    };
  }

  const chunks = chunkInfo.map((info) => materialize(info.startIndex, info.endIndex));

  return {
    chunks,
    chunkInfo,
    totalElements,
    numChunks: chunks.length,
  };
}

/**
 * Chunk a Float64Array into multiple smaller arrays.
 *
 * Split ranges are views (`subarray`). A single planned chunk returns `data`
 * itself.
 *
 * @param data - The array to chunk
 * @param options - Chunking options
 * @returns Chunked data with metadata
 */
export function chunkFloat64Array(
  data: Float64Array,
  options: ChunkOptions = {}
): ChunkResult<Float64Array> {
  const { minChunkSize } = normalizeChunkOptions(options);
  return assembleChunks(data.length, options, minChunkSize, data, (start, end) =>
    data.subarray(start, end)
  );
}

/**
 * Chunk a generic array into multiple smaller arrays.
 *
 * Split ranges are copies (`slice`). A single planned chunk returns `data`
 * itself. `planChunks` is called with minimum size 0, which is not the
 * Float64 default.
 *
 * @param data - The array to chunk
 * @param options - Chunking options
 * @returns Chunked data with metadata
 */
export function chunkArray<T>(data: T[], options: ChunkOptions = {}): ChunkResult<T[]> {
  return assembleChunks(data.length, options, 0, data, (start, end) => data.slice(start, end));
}

/**
 * Merge chunked results back into a single array
 *
 * @param chunks - Array of chunk results
 * @returns Merged array
 */
export function mergeFloat64Chunks(chunks: Float64Array[]): Float64Array {
  if (chunks.length === 0) return new Float64Array(0);
  if (chunks.length === 1) return chunks[0];

  const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const result = new Float64Array(totalLength);

  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }

  return result;
}

/**
 * Merge generic array chunks
 *
 * @param chunks - Array of chunk results
 * @returns Merged array
 */
export function mergeArrayChunks<T>(chunks: T[][]): T[] {
  if (chunks.length === 0) return [];
  if (chunks.length === 1) return chunks[0];

  return chunks.flat();
}

/**
 * Determine if an array should be parallelized based on size
 *
 * @param elementCount - Number of elements
 * @param threshold - Minimum elements for parallelization (default: 10000)
 * @returns Whether parallelization is recommended
 */
export function shouldParallelize(elementCount: number, threshold: number = 10000): boolean {
  return elementCount >= threshold;
}

/**
 * Calculate the memory size of a Float64Array in bytes
 *
 * @param data - The array
 * @returns Size in bytes
 */
export function memorySizeBytes(data: Float64Array): number {
  return data.byteLength;
}

/**
 * Create a range partitioner for parallel iteration
 *
 * @param start - Start of range (inclusive)
 * @param end - End of range (exclusive)
 * @param options - Chunking options
 * @returns Array of [start, end] pairs for each chunk
 */
export function partitionRange(
  start: number,
  end: number,
  options: ChunkOptions = {}
): Array<[number, number]> {
  const totalElements = end - start;
  const numChunks = calculateOptimalChunks(totalElements, options);

  if (numChunks <= 1) {
    return [[start, end]];
  }

  const partitions: Array<[number, number]> = [];
  const baseChunkSize = Math.floor(totalElements / numChunks);
  const remainder = totalElements % numChunks;

  let currentIndex = start;
  for (let i = 0; i < numChunks; i++) {
    const thisChunkSize = baseChunkSize + (i < remainder ? 1 : 0);
    const endIndex = currentIndex + thisChunkSize;

    partitions.push([currentIndex, endIndex]);
    currentIndex = endIndex;
  }

  return partitions;
}

/**
 * Create a 2D partition for matrix operations
 *
 * @param rows - Number of rows
 * @param cols - Number of columns
 * @param options - Chunking options
 * @returns Array of [rowStart, rowEnd, colStart, colEnd] tuples
 */
export function partition2D(
  rows: number,
  cols: number,
  options: ChunkOptions = {}
): Array<[number, number, number, number]> {
  // For matrices, partition by rows (more cache-friendly)
  const rowPartitions = partitionRange(0, rows, options);

  return rowPartitions.map(([rowStart, rowEnd]) => [rowStart, rowEnd, 0, cols]);
}
