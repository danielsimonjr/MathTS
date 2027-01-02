/**
 * Matrix Market (.mtx) Exchange Format Reader, Writer, and Streaming I/O
 *
 * Implements coordinate and array formats for real, complex, integer, and
 * pattern fields with general, symmetric, skew-symmetric, and hermitian
 * symmetries, following:
 *
 *   Boisvert, R. F., Pozo, R., and Remington, K. A.,
 *   "The Matrix Market Exchange Formats: Initial Design",
 *   NISTIR 5935, National Institute of Standards and Technology, 1996.
 *
 * @packageDocumentation
 */

import { DenseMatrix } from '../../types/DenseMatrix.js';
import { SparseMatrix } from '../../types/SparseMatrix.js';

export type MatrixMarketFormat = 'coordinate' | 'array';
export type MatrixMarketField = 'real' | 'complex' | 'integer' | 'pattern';
export type MatrixMarketSymmetry = 'general' | 'symmetric' | 'skew-symmetric' | 'hermitian';

export interface MatrixMarketHeader {
  object: 'matrix';
  format: MatrixMarketFormat;
  field: MatrixMarketField;
  symmetry: MatrixMarketSymmetry;
}

export interface ComplexMatrixMarketData {
  rows: number;
  cols: number;
  real: SparseMatrix | DenseMatrix;
  imag: SparseMatrix | DenseMatrix;
}

export interface MatrixMarketReadOptions {
  /** Expand symmetric, skew-symmetric, and hermitian entries to full storage (default: true). */
  expandSymmetry?: boolean;
}

export interface MatrixMarketReadResult {
  header: MatrixMarketHeader;
  comments: string[];
  matrix: SparseMatrix | DenseMatrix | ComplexMatrixMarketData;
}

export interface MatrixMarketWriteOptions {
  format?: MatrixMarketFormat;
  field?: MatrixMarketField;
  symmetry?: MatrixMarketSymmetry;
  /** Optional comment lines (written with a leading `% `). */
  comments?: string[];
  /** Number of significant digits for floating-point values (default: 17). */
  precision?: number;
  /** Drop entries with |value| <= dropTolerance in coordinate format (default: 0). */
  dropTolerance?: number;
  /** Number of lines per yielded chunk in writeMatrixMarketStream (default: 1024). */
  chunkLines?: number;
}

const VALID_FORMATS = new Set<string>(['coordinate', 'array']);
const VALID_FIELDS = new Set<string>(['real', 'complex', 'integer', 'pattern']);
const VALID_SYMMETRIES = new Set<string>(['general', 'symmetric', 'skew-symmetric', 'hermitian']);

function validateHeaderCombination(
  format: MatrixMarketFormat,
  field: MatrixMarketField,
  symmetry: MatrixMarketSymmetry
): void {
  if (format === 'array' && field === 'pattern') {
    throw new Error('Matrix Market array format does not support field "pattern"');
  }
  if (symmetry === 'hermitian' && field !== 'complex') {
    throw new Error('Matrix Market hermitian symmetry requires field "complex"');
  }
  if (symmetry === 'skew-symmetric' && field === 'pattern') {
    throw new Error('Matrix Market skew-symmetric symmetry does not support field "pattern"');
  }
}

/**
 * Parse and validate the `%%MatrixMarket` banner line.
 */
export function parseMatrixMarketHeader(line: string): MatrixMarketHeader {
  const trimmed = line.trim();
  const tokens = trimmed.split(/\s+/);
  if (tokens.length !== 5 || tokens[0] !== '%%MatrixMarket') {
    throw new Error(`Invalid Matrix Market header line: "${trimmed}"`);
  }
  const object = tokens[1]!.toLowerCase();
  const format = tokens[2]!.toLowerCase();
  const field = tokens[3]!.toLowerCase();
  const symmetry = tokens[4]!.toLowerCase();

  if (object !== 'matrix') {
    throw new Error(`Unsupported Matrix Market object "${object}" (expected "matrix")`);
  }
  if (!VALID_FORMATS.has(format)) {
    throw new Error(`Invalid Matrix Market format "${format}"`);
  }
  if (!VALID_FIELDS.has(field)) {
    throw new Error(`Invalid Matrix Market field "${field}"`);
  }
  if (!VALID_SYMMETRIES.has(symmetry)) {
    throw new Error(`Invalid Matrix Market symmetry "${symmetry}"`);
  }

  const header: MatrixMarketHeader = {
    object: 'matrix',
    format: format as MatrixMarketFormat,
    field: field as MatrixMarketField,
    symmetry: symmetry as MatrixMarketSymmetry,
  };
  validateHeaderCombination(header.format, header.field, header.symmetry);
  return header;
}

function parseFiniteNumber(token: string, context: string): number {
  const value = Number(token);
  if (!Number.isFinite(value)) {
    throw new Error(`Invalid numeric value "${token}" in ${context}`);
  }
  return value;
}

function parsePositiveIndex(token: string, max: number, label: string): number {
  const idx = Number(token);
  if (!Number.isInteger(idx) || idx < 1 || idx > max) {
    throw new Error(`Matrix Market ${label} index ${token} out of bounds [1, ${max}]`);
  }
  return idx - 1;
}

function parseNonNegativeInt(token: string, label: string): number {
  const n = Number(token);
  if (!Number.isInteger(n) || n < 0) {
    throw new Error(`Invalid Matrix Market ${label}: "${token}"`);
  }
  return n;
}

function isComplexData(
  input: SparseMatrix | DenseMatrix | ComplexMatrixMarketData
): input is ComplexMatrixMarketData {
  return !(input instanceof SparseMatrix) && !(input instanceof DenseMatrix);
}

class MatrixMarketParserState {
  header: MatrixMarketHeader | null = null;
  comments: string[] = [];
  rows = 0;
  cols = 0;
  expectedEntries = 0;
  seenEntries = 0;
  private hasSize = false;
  private readonly expandSymmetry: boolean;

  // Coordinate buffers
  private coordRows: number[] = [];
  private coordCols: number[] = [];
  private coordReal: number[] = [];
  private coordImag: number[] = [];

  // Array buffers (row-major flat DenseMatrix storage)
  private arrayReal: Float64Array = new Float64Array(0);
  private arrayImag: Float64Array = new Float64Array(0);
  private arrayRow = 0;
  private arrayCol = 0;

  constructor(options?: MatrixMarketReadOptions) {
    this.expandSymmetry = options?.expandSymmetry !== false;
  }

  feedLine(rawLine: string): void {
    const line = rawLine.trim();
    if (line.length === 0) {
      return;
    }

    if (this.header === null) {
      this.header = parseMatrixMarketHeader(line);
      return;
    }

    if (line.startsWith('%')) {
      this.comments.push(line.slice(1).trim());
      return;
    }

    const tokens = line.split(/\s+/);

    if (!this.hasSize) {
      if (this.header.format === 'coordinate') {
        if (tokens.length < 3) {
          throw new Error(`Invalid Matrix Market coordinate size line: "${line}"`);
        }
        this.rows = parseNonNegativeInt(tokens[0]!, 'row count');
        this.cols = parseNonNegativeInt(tokens[1]!, 'column count');
        this.expectedEntries = parseNonNegativeInt(tokens[2]!, 'entry count');
      } else {
        if (tokens.length < 2) {
          throw new Error(`Invalid Matrix Market array size line: "${line}"`);
        }
        this.rows = parseNonNegativeInt(tokens[0]!, 'row count');
        this.cols = parseNonNegativeInt(tokens[1]!, 'column count');
        if (this.header.symmetry === 'general') {
          this.expectedEntries = this.rows * this.cols;
        } else {
          if (this.rows !== this.cols) {
            throw new Error(
              `Matrix Market ${this.header.symmetry} matrix must be square, got ${this.rows}x${this.cols}`
            );
          }
          if (this.header.symmetry === 'skew-symmetric') {
            this.expectedEntries = (this.rows * (this.rows - 1)) / 2;
            this.arrayRow = 1;
            this.arrayCol = 0;
          } else {
            this.expectedEntries = (this.rows * (this.rows + 1)) / 2;
            this.arrayRow = 0;
            this.arrayCol = 0;
          }
        }
        this.arrayReal = new Float64Array(this.rows * this.cols);
        if (this.header.field === 'complex') {
          this.arrayImag = new Float64Array(this.rows * this.cols);
        }
      }
      if (this.header.symmetry !== 'general' && this.rows !== this.cols) {
        throw new Error(
          `Matrix Market ${this.header.symmetry} matrix must be square, got ${this.rows}x${this.cols}`
        );
      }
      this.hasSize = true;
      return;
    }

    if (this.seenEntries >= this.expectedEntries) {
      throw new Error(`Matrix Market data exceeds declared entry count (${this.expectedEntries})`);
    }

    if (this.header.format === 'coordinate') {
      this.feedCoordinateLine(tokens);
    } else {
      this.feedArrayLine(tokens);
    }
    this.seenEntries++;
  }

  private feedCoordinateLine(tokens: string[]): void {
    const { field, symmetry } = this.header!;
    const minTokens = field === 'pattern' ? 2 : field === 'complex' ? 4 : 3;
    if (tokens.length < minTokens) {
      throw new Error(`Invalid Matrix Market coordinate entry: expected ${minTokens} tokens`);
    }

    const r = parsePositiveIndex(tokens[0]!, this.rows, 'row');
    const c = parsePositiveIndex(tokens[1]!, this.cols, 'column');
    const re = field === 'pattern' ? 1 : parseFiniteNumber(tokens[2]!, 'coordinate entry');
    const im = field === 'complex' ? parseFiniteNumber(tokens[3]!, 'coordinate entry') : 0;

    this.coordRows.push(r);
    this.coordCols.push(c);
    this.coordReal.push(re);
    if (field === 'complex') {
      this.coordImag.push(im);
    }

    if (this.expandSymmetry && symmetry !== 'general' && r !== c) {
      this.coordRows.push(c);
      this.coordCols.push(r);
      if (symmetry === 'symmetric') {
        this.coordReal.push(re);
        if (field === 'complex') this.coordImag.push(im);
      } else if (symmetry === 'skew-symmetric') {
        this.coordReal.push(-re);
        if (field === 'complex') this.coordImag.push(-im);
      } else if (symmetry === 'hermitian') {
        this.coordReal.push(re);
        this.coordImag.push(-im);
      }
    }
  }

  private feedArrayLine(tokens: string[]): void {
    const { field, symmetry } = this.header!;
    const minTokens = field === 'complex' ? 2 : 1;
    if (tokens.length < minTokens) {
      throw new Error(`Invalid Matrix Market array entry: expected ${minTokens} tokens`);
    }

    const r = this.arrayRow;
    const c = this.arrayCol;
    const re = parseFiniteNumber(tokens[0]!, 'array entry');
    const im = field === 'complex' ? parseFiniteNumber(tokens[1]!, 'array entry') : 0;

    const idx = r * this.cols + c;
    this.arrayReal[idx] = re;
    if (field === 'complex') {
      this.arrayImag[idx] = im;
    }

    if (this.expandSymmetry && symmetry !== 'general' && r !== c) {
      const symIdx = c * this.cols + r;
      if (symmetry === 'symmetric') {
        this.arrayReal[symIdx] = re;
        if (field === 'complex') this.arrayImag[symIdx] = im;
      } else if (symmetry === 'skew-symmetric') {
        this.arrayReal[symIdx] = -re;
        if (field === 'complex') this.arrayImag[symIdx] = -im;
      } else if (symmetry === 'hermitian') {
        this.arrayReal[symIdx] = re;
        this.arrayImag[symIdx] = -im;
      }
    }

    this.arrayRow++;
    if (this.arrayRow >= this.rows) {
      this.arrayCol++;
      if (symmetry === 'general') {
        this.arrayRow = 0;
      } else if (symmetry === 'skew-symmetric') {
        this.arrayRow = this.arrayCol + 1;
      } else {
        this.arrayRow = this.arrayCol;
      }
    }
  }

  finalize(): MatrixMarketReadResult {
    if (this.header === null) {
      throw new Error('Matrix Market input is empty (missing header line)');
    }
    if (!this.hasSize) {
      throw new Error('Matrix Market input is missing size line');
    }
    if (this.seenEntries !== this.expectedEntries) {
      throw new Error(
        `Matrix Market entry count mismatch: expected ${this.expectedEntries}, got ${this.seenEntries}`
      );
    }

    if (this.header.format === 'coordinate') {
      if (this.header.field === 'complex') {
        const realEntries = this.coordRows.map((row, i) => ({
          row,
          col: this.coordCols[i]!,
          value: this.coordReal[i]!,
        }));
        const imagEntries = this.coordRows.map((row, i) => ({
          row,
          col: this.coordCols[i]!,
          value: this.coordImag[i]!,
        }));
        const real = SparseMatrix.fromCOO(this.rows, this.cols, realEntries);
        const imag = SparseMatrix.fromCOO(this.rows, this.cols, imagEntries);
        return {
          header: this.header,
          comments: this.comments,
          matrix: { rows: this.rows, cols: this.cols, real, imag },
        };
      }
      const entries = this.coordRows.map((row, i) => ({
        row,
        col: this.coordCols[i]!,
        value: this.coordReal[i]!,
      }));
      const matrix = SparseMatrix.fromCOO(this.rows, this.cols, entries);
      return { header: this.header, comments: this.comments, matrix };
    }

    if (this.header.field === 'complex') {
      const real = new DenseMatrix(this.rows, this.cols, this.arrayReal);
      const imag = new DenseMatrix(this.rows, this.cols, this.arrayImag);
      return {
        header: this.header,
        comments: this.comments,
        matrix: { rows: this.rows, cols: this.cols, real, imag },
      };
    }
    const matrix = new DenseMatrix(this.rows, this.cols, this.arrayReal);
    return { header: this.header, comments: this.comments, matrix };
  }
}

/**
 * Parse a Matrix Market (`.mtx`) document from a string.
 */
export function readMatrixMarket(
  content: string,
  options?: MatrixMarketReadOptions
): MatrixMarketReadResult {
  const parser = new MatrixMarketParserState(options);
  let start = 0;
  const len = content.length;
  while (start <= len) {
    let end = content.indexOf('\n', start);
    if (end === -1) end = len;
    parser.feedLine(content.slice(start, end));
    if (end === len) break;
    start = end + 1;
  }
  return parser.finalize();
}

async function* iterateChunks(
  source: AsyncIterable<string | Uint8Array> | ReadableStream<string | Uint8Array>
): AsyncGenerator<string | Uint8Array> {
  if (Symbol.asyncIterator in source) {
    for await (const chunk of source as AsyncIterable<string | Uint8Array>) {
      yield chunk;
    }
    return;
  }
  const reader = (source as ReadableStream<string | Uint8Array>).getReader();
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value !== undefined) yield value;
    }
  } finally {
    reader.releaseLock();
  }
}

/**
 * Stream-parse a Matrix Market (`.mtx`) document from chunked text or UTF-8 bytes.
 */
export async function readMatrixMarketStream(
  source: AsyncIterable<string | Uint8Array> | ReadableStream<string | Uint8Array>,
  options?: MatrixMarketReadOptions
): Promise<MatrixMarketReadResult> {
  const parser = new MatrixMarketParserState(options);
  const decoder = new TextDecoder('utf-8');
  let remainder = '';

  for await (const chunk of iterateChunks(source)) {
    const text = typeof chunk === 'string' ? chunk : decoder.decode(chunk, { stream: true });
    remainder += text;
    let newlineIdx = remainder.indexOf('\n');
    while (newlineIdx !== -1) {
      parser.feedLine(remainder.slice(0, newlineIdx));
      remainder = remainder.slice(newlineIdx + 1);
      newlineIdx = remainder.indexOf('\n');
    }
  }

  remainder += decoder.decode();
  if (remainder.length > 0) {
    parser.feedLine(remainder);
  }
  return parser.finalize();
}

function formatScalar(value: number, field: MatrixMarketField, precision: number): string {
  if (field === 'integer') {
    return String(Math.round(value));
  }
  return Number.isInteger(value) ? String(value) : value.toPrecision(precision);
}

function extractCoordinateLines(
  input: SparseMatrix | DenseMatrix | ComplexMatrixMarketData,
  field: MatrixMarketField,
  symmetry: MatrixMarketSymmetry,
  precision: number,
  dropTolerance: number
): string[] {
  const isComplex = isComplexData(input);
  const reMat = isComplex ? input.real : input;
  const imMat = isComplex ? input.imag : null;
  const rows = reMat.rows;
  const cols = reMat.cols;
  const lines: string[] = [];

  if (!isComplex && reMat instanceof SparseMatrix) {
    const { values, colIndices, rowPointers } = reMat.getCSR();
    for (let r = 0; r < rows; r++) {
      const start = rowPointers[r]!;
      const end = rowPointers[r + 1]!;
      for (let p = start; p < end; p++) {
        const c = colIndices[p]!;
        const v = values[p]!;
        if (Math.abs(v) <= dropTolerance) continue;
        if (symmetry === 'symmetric' && c > r) continue;
        if (symmetry === 'skew-symmetric' && c >= r) continue;
        if (field === 'pattern') {
          lines.push(`${r + 1} ${c + 1}`);
        } else {
          lines.push(`${r + 1} ${c + 1} ${formatScalar(v, field, precision)}`);
        }
      }
    }
    return lines;
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if ((symmetry === 'symmetric' || symmetry === 'hermitian') && c > r) continue;
      if (symmetry === 'skew-symmetric' && c >= r) continue;
      const re = reMat.get(r, c);
      const im = imMat ? imMat.get(r, c) : 0;
      const mag = imMat ? Math.hypot(re, im) : Math.abs(re);
      if (mag <= dropTolerance) continue;
      if (field === 'pattern') {
        lines.push(`${r + 1} ${c + 1}`);
      } else if (field === 'complex') {
        lines.push(
          `${r + 1} ${c + 1} ${formatScalar(re, field, precision)} ${formatScalar(im, field, precision)}`
        );
      } else {
        lines.push(`${r + 1} ${c + 1} ${formatScalar(re, field, precision)}`);
      }
    }
  }
  return lines;
}

function extractArrayLines(
  input: SparseMatrix | DenseMatrix | ComplexMatrixMarketData,
  field: MatrixMarketField,
  symmetry: MatrixMarketSymmetry,
  precision: number
): string[] {
  const isComplex = isComplexData(input);
  const reMat = isComplex ? input.real : input;
  const imMat = isComplex ? input.imag : null;
  const rows = reMat.rows;
  const cols = reMat.cols;
  const lines: string[] = [];

  for (let c = 0; c < cols; c++) {
    const rStart = symmetry === 'general' ? 0 : symmetry === 'skew-symmetric' ? c + 1 : c;
    for (let r = rStart; r < rows; r++) {
      const re = reMat.get(r, c);
      if (field === 'complex') {
        const im = imMat ? imMat.get(r, c) : 0;
        lines.push(`${formatScalar(re, field, precision)} ${formatScalar(im, field, precision)}`);
      } else {
        lines.push(formatScalar(re, field, precision));
      }
    }
  }
  return lines;
}

function resolveWriteOptions(
  input: SparseMatrix | DenseMatrix | ComplexMatrixMarketData,
  options?: MatrixMarketWriteOptions
): {
  format: MatrixMarketFormat;
  field: MatrixMarketField;
  symmetry: MatrixMarketSymmetry;
  comments: string[];
  precision: number;
  dropTolerance: number;
  chunkLines: number;
} {
  const isComplex = isComplexData(input);
  const format: MatrixMarketFormat =
    options?.format ?? (input instanceof DenseMatrix ? 'array' : 'coordinate');
  const field: MatrixMarketField = options?.field ?? (isComplex ? 'complex' : 'real');
  const symmetry: MatrixMarketSymmetry = options?.symmetry ?? 'general';
  validateHeaderCombination(format, field, symmetry);

  if (symmetry !== 'general' && input.rows !== input.cols) {
    throw new Error(
      `Matrix Market ${symmetry} matrix must be square, got ${input.rows}x${input.cols}`
    );
  }
  return {
    format,
    field,
    symmetry,
    comments: options?.comments ?? [],
    precision: options?.precision ?? 17,
    dropTolerance: options?.dropTolerance ?? 0,
    chunkLines: Math.max(1, options?.chunkLines ?? 1024),
  };
}

/**
 * Serialize a matrix to Matrix Market (`.mtx`) format.
 */
export function writeMatrixMarket(
  input: SparseMatrix | DenseMatrix | ComplexMatrixMarketData,
  options?: MatrixMarketWriteOptions
): string {
  const cfg = resolveWriteOptions(input, options);
  const headerLines = [
    `%%MatrixMarket matrix ${cfg.format} ${cfg.field} ${cfg.symmetry}`,
    ...cfg.comments.map((c) => `% ${c}`),
  ];

  if (cfg.format === 'coordinate') {
    const dataLines = extractCoordinateLines(
      input,
      cfg.field,
      cfg.symmetry,
      cfg.precision,
      cfg.dropTolerance
    );
    headerLines.push(`${input.rows} ${input.cols} ${dataLines.length}`);
    return [...headerLines, ...dataLines].join('\n') + '\n';
  }

  const dataLines = extractArrayLines(input, cfg.field, cfg.symmetry, cfg.precision);
  headerLines.push(`${input.rows} ${input.cols}`);
  return [...headerLines, ...dataLines].join('\n') + '\n';
}

/**
 * Stream-serialize a matrix to Matrix Market (`.mtx`) format in batched text chunks.
 */
export async function* writeMatrixMarketStream(
  input: SparseMatrix | DenseMatrix | ComplexMatrixMarketData,
  options?: MatrixMarketWriteOptions
): AsyncGenerator<string, void, undefined> {
  const cfg = resolveWriteOptions(input, options);
  const headerLines = [
    `%%MatrixMarket matrix ${cfg.format} ${cfg.field} ${cfg.symmetry}`,
    ...cfg.comments.map((c) => `% ${c}`),
  ];

  const dataLines =
    cfg.format === 'coordinate'
      ? extractCoordinateLines(input, cfg.field, cfg.symmetry, cfg.precision, cfg.dropTolerance)
      : extractArrayLines(input, cfg.field, cfg.symmetry, cfg.precision);

  headerLines.push(
    cfg.format === 'coordinate'
      ? `${input.rows} ${input.cols} ${dataLines.length}`
      : `${input.rows} ${input.cols}`
  );
  yield headerLines.join('\n') + '\n';

  for (let i = 0; i < dataLines.length; i += cfg.chunkLines) {
    yield dataLines.slice(i, i + cfg.chunkLines).join('\n') + '\n';
  }
}
