/**
 * Tables of data as text: CSV (RFC 4180) and the space-separated PRN form of Mathcad.
 *
 * The functions work on text, so they run in a browser too. The host reads and writes the files.
 *
 * @packageDocumentation
 */

/** One cell that {@link readCsv} gives. */
export type CsvCell = number | string;

/** Options of {@link readCsv}. */
export interface ReadCsvOptions<E = string> {
  /** The character between the cells. Default a comma. */
  delimiter?: string;
  /** Rows to read, counted from 1: the first, or `[first, last]`. Default all. */
  rows?: number | readonly [number, number];
  /** Columns to read, counted from 1: the first, or `[first, last]`. Default all. */
  cols?: number | readonly [number, number];
  /** The value of an empty cell, and of a cell that a short row does not have. Default `''`. */
  empty?: E;
  /** Turn a cell that is a number into one. Default true. */
  numbers?: boolean;
}

/** Options of {@link writeCsv}. */
export interface WriteCsvOptions {
  /** The character between the cells. Default a comma. */
  delimiter?: string;
  /** The end of a line. Default `\n`; RFC 4180 has `\r\n`. */
  newline?: '\n' | '\r\n';
}

const NUMBER = /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/;

function checkDelimiter(fn: string, delimiter: string): void {
  if (typeof delimiter !== 'string' || delimiter.length !== 1 || /["\r\n]/.test(delimiter)) {
    throw new RangeError(`${fn}: the delimiter must be one character, not a quote or a line end`);
  }
}

/** The cells of CSV text. A quoted cell keeps its delimiters, line ends and doubled quotes. */
function cells(text: string, delimiter: string): { text: string; quoted: boolean }[][] {
  const rows: { text: string; quoted: boolean }[][] = [];
  let row: { text: string; quoted: boolean }[] = [];
  let i = text.startsWith('\uFEFF') ? 1 : 0;
  while (i < text.length) {
    let cell = '';
    const quoted = text[i] === '"';
    if (quoted) {
      for (i++; ; i++) {
        if (i >= text.length) throw new SyntaxError('readCsv: a quoted cell has no end');
        if (text[i] !== '"') cell += text[i];
        else if (text[i + 1] === '"') cell += text[i++];
        else break;
      }
      i++;
    }
    const start = i;
    while (i < text.length && text[i] !== delimiter && text[i] !== '\n' && text[i] !== '\r') i++;
    const rest = text.slice(start, i);
    if (quoted && rest.trim() !== '') {
      throw new SyntaxError(`readCsv: text after a quoted cell in row ${rows.length + 1}`);
    }
    row.push({ text: quoted ? cell : rest, quoted });
    if (text[i] === delimiter) {
      // A delimiter at the very end leaves one more, empty cell.
      if (++i < text.length) continue;
      row.push({ text: '', quoted: false });
    }
    if (text[i] === '\r') i++;
    if (text[i] === '\n') i++;
    rows.push(row);
    row = [];
  }
  return rows;
}

/** Read `rows` or `cols` as positions from 0; the end is `length` when it is not given. */
function span(
  name: string,
  given: number | readonly [number, number] | undefined,
  length: number
): [number, number] {
  if (given === undefined) return [0, length];
  const [first, last] = typeof given === 'number' ? [given, length] : given;
  if (!Number.isInteger(first) || !Number.isInteger(last) || first < 1) {
    throw new RangeError(`readCsv: ${name} must be integers that count from 1`);
  }
  if (first > length || (typeof given !== 'number' && (last < first || last > length))) {
    throw new RangeError(`readCsv: the text has ${length} ${name}, not ${String(given)}`);
  }
  return [first - 1, last];
}

/**
 * Read CSV text into rows of cells of equal length.
 *
 * @param text - The content of the file
 * @param options - `{ delimiter, rows, cols, empty, numbers }`
 * @returns The rows. A cell that is a number gives one; a quoted cell stays a text
 * @throws SyntaxError when a quoted cell does not end
 *
 * @example
 * ```ts
 * readCsv('t,"x, m"\n0,1.5\n1,2'); // [['t', 'x, m'], [0, 1.5], [1, 2]]
 * readCsv('t,x\n0,1.5\n1,2', { rows: 2 }); // [[0, 1.5], [1, 2]]
 * ```
 */
export function readCsv<E = string>(
  text: string,
  options: ReadCsvOptions<E> = {}
): Array<Array<CsvCell | E>> {
  if (typeof text !== 'string') throw new TypeError('readCsv: expected the text of the file');
  const { delimiter = ',', numbers = true } = options;
  const empty = ('empty' in options ? options.empty : '') as E;
  checkDelimiter('readCsv', delimiter);
  const all = cells(text, delimiter);
  const [top, bottom] = span('rows', options.rows, all.length);
  const width = all.reduce((most, row) => Math.max(most, row.length), 0);
  const [left, right] = span('cols', options.cols, width);
  return all.slice(top, bottom).map((row) =>
    Array.from({ length: right - left }, (_, i) => {
      const cell = row[left + i];
      if (cell === undefined || (!cell.quoted && cell.text.trim() === '')) return empty;
      const value = cell.text.trim();
      return numbers && !cell.quoted && NUMBER.test(value) ? Number(value) : cell.text;
    })
  );
}

/** The rows of a table: nested lists, a matrix, or a vector as one column. */
function rowsOf(fn: string, data: unknown): unknown[][] {
  const list: unknown =
    data !== null && typeof data === 'object' && !Array.isArray(data) ? data.valueOf() : data;
  if (!Array.isArray(list)) throw new TypeError(`${fn}: expected a matrix or a vector`);
  return list.map((row: unknown) => (Array.isArray(row) ? row : [row]));
}

function cellText(fn: string, cell: unknown): string {
  if (cell === null || cell === undefined) return '';
  if (typeof cell === 'object') {
    const text = String(cell);
    if (Array.isArray(cell) || text === '[object Object]') {
      throw new TypeError(`${fn}: a cell must be a single value`);
    }
    return text;
  }
  if (typeof cell === 'function' || typeof cell === 'symbol') {
    throw new TypeError(`${fn}: a cell must be a single value`);
  }
  return String(cell);
}

/**
 * Write rows of values as CSV text. Each number keeps all its digits, so {@link readCsv} gives the
 * same numbers back.
 *
 * @param data - A matrix or nested lists; a vector gives one column
 * @param options - `{ delimiter, newline }`
 *
 * @example
 * ```ts
 * writeCsv([['t', 'x, m'], [0, 1.5]]); // 't,"x, m"\n0,1.5\n'
 * ```
 */
export function writeCsv(data: unknown, options: WriteCsvOptions = {}): string {
  const { delimiter = ',', newline = '\n' } = options;
  checkDelimiter('writeCsv', delimiter);
  if (newline !== '\n' && newline !== '\r\n') {
    throw new RangeError('writeCsv: newline must be "\\n" or "\\r\\n"');
  }
  const write = (cell: unknown): string => {
    const text = cellText('writeCsv', cell);
    // A text that looks like a number is quoted, so it stays a text when it is read.
    const isNumericText = typeof cell === 'string' && NUMBER.test(text.trim());
    const quote =
      isNumericText ||
      text.includes(delimiter) ||
      /["\r\n]|^\s|\s$/.test(text) ||
      (typeof cell === 'string' && text === '');
    return quote ? `"${text.replaceAll('"', '""')}"` : text;
  };
  return rowsOf('writeCsv', data)
    .map((row) => row.map(write).join(delimiter) + newline)
    .join('');
}

/**
 * Read a table of numbers that are separated by spaces, tabs, commas or semicolons.
 *
 * @param text - The content of the file
 * @returns The rows, all of the same length
 * @throws SyntaxError for a cell that is no number and for rows of different lengths
 */
export function readPrn(text: string): number[][] {
  if (typeof text !== 'string') throw new TypeError('readPrn: expected the text of the file');
  const rows = text
    .split(/\r\n?|\n/)
    .map((line) => line.trim())
    .filter((line) => line !== '')
    .map((line, i) =>
      line.split(/\s*[,;]\s*|\s+/).map((cell) => {
        if (!NUMBER.test(cell)) {
          throw new SyntaxError(`readPrn: "${cell}" in row ${i + 1} is not a number`);
        }
        return Number(cell);
      })
    );
  if (rows.some((row) => row.length !== rows[0]?.length)) {
    throw new SyntaxError('readPrn: the rows have different lengths');
  }
  return rows;
}

/** Options of {@link writePrn}. */
export interface WritePrnOptions {
  /** Significant digits (Mathcad `PRNPRECISION`). Default 4. */
  precision?: number;
  /** Least width of a column (Mathcad `PRNCOLWIDTH`). Default 8. */
  columnWidth?: number;
}

/**
 * Write a table of numbers in columns of equal width.
 *
 * @param data - A matrix or nested lists; a vector gives one column
 * @param options - `{ precision, columnWidth }`
 */
export function writePrn(data: unknown, options: WritePrnOptions = {}): string {
  const { precision = 4, columnWidth = 8 } = options;
  for (const [name, value] of Object.entries({ precision, columnWidth })) {
    if (!Number.isInteger(value) || value < 1 || value > 100) {
      throw new RangeError(`writePrn: ${name} must be an integer from 1 to 100`);
    }
  }
  return rowsOf('writePrn', data)
    .map((row) => {
      const line = row.map((cell) => {
        if (typeof cell !== 'number' || !Number.isFinite(cell)) {
          throw new TypeError('writePrn: every cell must be a finite number');
        }
        const text = String(Number(cell.toPrecision(precision)));
        // One space always separates two columns, also when a number is wider than its column.
        return (text.length < columnWidth ? '' : ' ') + text.padStart(columnWidth);
      });
      return `${line.join('')}\n`;
    })
    .join('');
}
