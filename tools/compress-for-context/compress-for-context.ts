#!/usr/bin/env node
/**
 * CTON Context Compressor
 * Compresses files for LLM context windows using format-specific strategies.
 *
 * Usage: bun compress-for-context.ts <input> [options]   (or the binary of `npm run build:exe`)
 *
 * Self-contained - no external dependencies beyond Node.js built-ins.
 * Output format CTON/2 (see "CTON/2 compressed format" below): light and medium are
 * lossless, aggressive is lossless after its documented normalization.
 *
 * @version 3.0.0
 * @license MIT
 */

import * as fs from 'fs';
import * as path from 'path';

// ============================================================================
// Types
// ============================================================================

interface CompressionResult {
  compressed: string;
  legend: Record<string, string>;
  stats: CompressionStats;
}

interface CompressionStats {
  originalSize: number;
  compressedSize: number;
  compressionRatio: number;
  estimatedTokensBefore: number;
  estimatedTokensAfter: number;
  tokenSavings: number;
  tokenSavingsPercent: number;
}

interface BatchResult {
  file: string;
  success: boolean;
  stats?: CompressionStats;
  error?: string;
  outputFile?: string;
}

interface CLIOptions {
  input: string;
  inputs: string[]; // For batch mode
  output: string;
  format: FileFormat | 'auto';
  level: CompressionLevel;
  includeLegend: boolean;
  showStats: boolean;
  dryRun: boolean;
  help: boolean;
  batch: boolean;
  decompress: boolean;
  recursive: boolean;
  pattern: string; // Glob pattern for batch
}

type FileFormat =
  | 'json'
  | 'yaml'
  | 'markdown'
  | 'csv'
  | 'tsv'
  | 'text'
  | 'log'
  | 'typescript'
  | 'javascript'
  | 'xml'
  | 'html';
type CompressionLevel = 'light' | 'medium' | 'aggressive';

interface Compressor {
  compress(content: string, level: CompressionLevel): CompressionResult;
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Estimate token count using GPT-style tokenization heuristic.
 * Roughly 1 token per 4 characters for English text.
 */
function estimateTokens(text: string): number {
  // More accurate: count words and punctuation
  const words = text.split(/\s+/).filter((w) => w.length > 0).length;
  const punctuation = (text.match(/[^\w\s]/g) || []).length;
  const numbers = (text.match(/\d+/g) || []).length;

  // Tokens ≈ words + punctuation/2 + some overhead for special chars
  return Math.ceil(words + punctuation * 0.5 + numbers * 0.5);
}

/**
 * Is `key` a canonical array index ("0", "17")? JavaScript orders such object keys before
 * every other key, so renaming a key into or out of this form would reorder the object.
 */
function isArrayIndexKey(key: string): boolean {
  return /^(?:0|[1-9]\d*)$/.test(key);
}

/**
 * Generate an abbreviation for a JSON key. `usable` decides whether a candidate may be used
 * (unique, not a real key of the document, shorter than the key); returns null when no
 * strategy yields a usable candidate.
 */
function generateAbbreviation(key: string, usable: (abbrev: string) => boolean): string | null {
  const words = key.split(/(?=[A-Z])|[_\-\s]+/);
  const candidates = [
    // Strategy 1: first letter of each camelCase/snake_case word
    words.map((w) => w[0]?.toLowerCase() || '').join(''),
    // Strategy 2: first 2 chars
    key.slice(0, 2).toLowerCase(),
    // Strategy 3: first char + last char
    (key[0] + key[key.length - 1]).toLowerCase(),
    // Strategy 4: first 3 chars
    key.slice(0, 3).toLowerCase(),
  ];
  for (const abbrev of candidates) {
    if (abbrev.length >= 1 && usable(abbrev)) return abbrev;
  }

  // Strategy 5: number suffix, on a base that cannot form an array index
  const base = /^\d*$/.test(key.slice(0, 2)) ? 'k' : key.slice(0, 2).toLowerCase();
  for (let counter = 1; `${base}${counter}`.length < key.length; counter++) {
    if (usable(`${base}${counter}`)) return `${base}${counter}`;
  }
  return null;
}

/**
 * Find repeated substrings and calculate compression potential.
 * Returns substrings sorted by net savings (highest first).
 */
function findRepeatedSubstrings(
  text: string,
  minLength: number,
  minOccurrences: number,
  maxSubstrings: number = 50
): Array<{ substring: string; count: number; savings: number }> {
  const substringCounts = new Map<string, number>();

  // Find substrings at natural boundaries (words, punctuation, etc.)
  // Split text into tokens at natural break points
  const tokens = text.split(/(\s+|[{}()[\]<>:;,."'`|=])/);

  // Build n-grams of consecutive tokens
  for (let n = 1; n <= 6; n++) {
    for (let i = 0; i <= tokens.length - n; i++) {
      const ngram = tokens.slice(i, i + n).join('');

      // Skip if too short, too long, or mostly whitespace
      if (ngram.length < minLength || ngram.length > 50) continue;
      if (/^\s*$/.test(ngram)) continue;
      if ((ngram.match(/\s/g) || []).length > ngram.length * 0.5) continue;

      // Skip substrings with unbalanced brackets or quotes
      const opens = (ngram.match(/[{([<]/g) || []).length;
      const closes = (ngram.match(/[})\]>]/g) || []).length;
      if (opens !== closes) continue;

      substringCounts.set(ngram, (substringCounts.get(ngram) || 0) + 1);
    }
  }

  // Also find common path patterns
  const pathPattern = /[a-zA-Z0-9_\-./]+\/[a-zA-Z0-9_\-./]+/g;
  let match;
  while ((match = pathPattern.exec(text)) !== null) {
    const path = match[0];
    if (path.length >= minLength) {
      substringCounts.set(path, (substringCounts.get(path) || 0) + 1);
    }
  }

  // Calculate savings for each substring
  const candidates: Array<{ substring: string; count: number; savings: number }> = [];

  for (const [substring, count] of substringCounts.entries()) {
    if (count >= minOccurrences) {
      // Abbreviation will be §X (2 chars for first 36, then §XX for more)
      const abbrevLength = 2;
      const legendCost = abbrevLength + substring.length + 4; // "§X=substring | "
      const savingsPerOccurrence = substring.length - abbrevLength;
      const netSavings = savingsPerOccurrence * count - legendCost;

      if (netSavings > 5) {
        candidates.push({ substring, count, savings: netSavings });
      }
    }
  }

  // Sort by savings (highest first)
  candidates.sort((a, b) => b.savings - a.savings);

  // Filter out substrings that overlap significantly with higher-value ones
  const selected: Array<{ substring: string; count: number; savings: number }> = [];
  const usedSubstrings: string[] = [];

  for (const candidate of candidates) {
    // Check similarity with already selected substrings
    let isTooSimilar = false;
    const candidateTrimmed = candidate.substring.trim();

    // Skip patterns that are just whitespace variations
    if (candidateTrimmed.length < 3) {
      continue;
    }

    for (const used of usedSubstrings) {
      const usedTrimmed = used.trim();

      // Check if one contains the other or they share 70%+ content
      if (used.includes(candidate.substring) || candidate.substring.includes(used)) {
        isTooSimilar = true;
        break;
      }

      // Check if trimmed versions are same or similar (space-padded variations)
      if (
        candidateTrimmed === usedTrimmed ||
        candidateTrimmed.includes(usedTrimmed) ||
        usedTrimmed.includes(candidateTrimmed)
      ) {
        isTooSimilar = true;
        break;
      }

      // Check character overlap on trimmed content
      const shorter = candidateTrimmed.length < usedTrimmed.length ? candidateTrimmed : usedTrimmed;
      const longer = candidateTrimmed.length >= usedTrimmed.length ? candidateTrimmed : usedTrimmed;
      if (longer.includes(shorter.slice(0, Math.floor(shorter.length * 0.7)))) {
        isTooSimilar = true;
        break;
      }
    }

    if (!isTooSimilar) {
      selected.push(candidate);
      usedSubstrings.push(candidate.substring);

      if (selected.length >= maxSubstrings) break;
    }
  }

  return selected;
}

/**
 * Calculate compression statistics.
 */
function calculateStats(original: string, compressed: string): CompressionStats {
  const originalSize = Buffer.byteLength(original, 'utf8');
  const compressedSize = Buffer.byteLength(compressed, 'utf8');
  const estimatedTokensBefore = estimateTokens(original);
  const estimatedTokensAfter = estimateTokens(compressed);

  return {
    originalSize,
    compressedSize,
    compressionRatio: compressedSize / originalSize,
    estimatedTokensBefore,
    estimatedTokensAfter,
    tokenSavings: estimatedTokensBefore - estimatedTokensAfter,
    tokenSavingsPercent:
      ((estimatedTokensBefore - estimatedTokensAfter) / estimatedTokensBefore) * 100,
  };
}

// ============================================================================
// CTON/2 compressed format
// ============================================================================
//
// Every text-format file this version writes starts with ONE header line:
//
//   <open>CTON/2 {"legend":{"§0":"value","§1":"value",...}}<close>
//
// where <open>/<close> is the format's comment syntax (`<!-- `/` -->` for markdown, html and
// xml; `# ` for yaml, csv and tsv; `// ` for typescript and javascript; nothing for text, log
// and JSON whose layout JSON.stringify cannot reproduce). The JSON of the header escapes `<`
// and `>`, so it cannot close the comment, and has no raw line break. The rest of the file
// is the BODY, read left to right:
//
//   - `§` followed by exactly W base-36 digits is a legend token (W is the same for every
//     token of the file: the token length in the legend minus 1); it stands for its value;
//   - `§§` stands for one literal `§`;
//   - every other character stands for itself.
//
// The encoder writes the body in one pass over the source, so a `§` of the source is always
// written as `§§` and can never be read as a token; the decoder expands the body in one pass,
// so an expanded value is never scanned again. Nothing else is abbreviated: there are no bare
// tokens that could also occur in ordinary text.
//
// JSON whose exact text JSON.stringify reproduces (indent of 2 or 4 spaces, a tab, or none;
// LF or CRLF; any trailing whitespace) stays JSON:
//
//   {"_cton":{"v":2,"keys":{"abbr":"key",...},"layout":{...}},"data":<data, keys renamed>}
//
// and is restored by walking the parsed structure and renaming KEYS (never values). No
// abbreviation equals a key of the document, so a real key is never renamed by mistake.
//
// A file without the header (and JSON without `_cton`) is the unversioned format of the
// earlier tool; decompress() still reads it (best effort, see decompressLegacy).

const CTON_TAG = 'CTON/2';
const SENTINEL = '§';

type LegendMap = Record<string, string>;

/** Comment syntax that wraps the header line of a format. */
function headerSyntax(format: FileFormat): { open: string; close: string } {
  switch (format) {
    case 'markdown':
    case 'html':
    case 'xml':
      return { open: '<!-- ', close: ' -->' };
    case 'yaml':
    case 'csv':
    case 'tsv':
      return { open: '# ', close: '' };
    case 'typescript':
    case 'javascript':
      return { open: '// ', close: '' };
    default:
      return { open: '', close: '' };
  }
}

/** JSON for the header line: no `<`/`>` (they could close an HTML comment), no line break. */
function headerJson(value: unknown): string {
  return JSON.stringify(value).replace(
    /[<>\u2028\u2029]/g,
    (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`
  );
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Read the CTON/2 header line. Returns null when the first line is not a header (an older,
 * unversioned file); throws when it is a header but cannot be read, so a damaged file is
 * reported instead of being "restored" by the legacy path.
 */
function parseHeader(content: string): { legend: LegendMap; body: string } | null {
  const end = content.indexOf('\n');
  const line = (end === -1 ? content : content.slice(0, end)).replace(/\r$/, '');
  const match = /^(?:<!-- |# |\/\/ )?CTON\/2 (\{.*\})(?: -->)?$/.exec(line);
  if (!match) return null;

  let meta: unknown;
  try {
    meta = JSON.parse(match[1]);
  } catch {
    throw new Error('Corrupt CTON/2 header: the legend is not valid JSON');
  }
  const legend = isPlainObject(meta) ? meta.legend : undefined;
  if (!isPlainObject(legend)) throw new Error('Corrupt CTON/2 header: no legend object');
  const tokens = Object.keys(legend);
  for (const token of tokens) {
    if (
      !/^§[0-9a-z]+$/.test(token) ||
      token.length !== tokens[0].length ||
      typeof legend[token] !== 'string'
    ) {
      throw new Error(`Corrupt CTON/2 header: bad legend entry "${token}"`);
    }
  }
  return { legend: legend as LegendMap, body: end === -1 ? '' : content.slice(end + 1) };
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Cut `text` into literal runs and candidate occurrences in ONE left-to-right pass. The
 * candidates are sorted longest first, so at each position the alternation takes the
 * longest candidate that matches there.
 */
function segment(
  text: string,
  candidates: string[]
): { parts: Array<string | number>; counts: number[] } {
  const counts = candidates.map(() => 0);
  if (candidates.length === 0) return { parts: [text], counts };
  const index = new Map(candidates.map((c, i) => [c, i]));
  const pattern = new RegExp(candidates.map(escapeRegExp).join('|'), 'g');
  const parts: Array<string | number> = [];
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    const i = index.get(match[0])!;
    parts.push(i);
    counts[i]++;
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return { parts, counts };
}

/** Base-36 digits needed to number `n` legend entries (at least 1). */
function tokenWidth(n: number): number {
  let width = 1;
  while (36 ** width < n) width++;
  return width;
}

/**
 * Encode `text` as a CTON/2 body. Only candidates whose occurrences save more than their
 * legend entry costs are kept; dropping one can move the matches of the others, so the
 * selection repeats until every kept candidate pays (each round only removes, so it ends).
 */
function encodeLegend(text: string, candidateList: string[]): { body: string; legend: LegendMap } {
  let candidates = [...new Set(candidateList)]
    // A candidate that starts or ends inside a surrogate pair would leave half a pair in the
    // body, which UTF-8 cannot store.
    .filter((c) => c.length > 0 && !/^[\uDC00-\uDFFF]/.test(c) && !/[\uD800-\uDBFF]$/.test(c))
    .sort((a, b) => b.length - a.length || (a < b ? -1 : a > b ? 1 : 0));

  let seg = segment(text, candidates);
  for (;;) {
    const width = tokenWidth(candidates.length);
    const keep = candidates.filter(
      (c, i) => seg.counts[i] * (c.length - 1 - width) > JSON.stringify(c).length + width + 5
    );
    if (keep.length === candidates.length) break;
    candidates = keep;
    seg = segment(text, candidates);
  }

  const width = tokenWidth(candidates.length);
  const tokens = candidates.map((_, i) => SENTINEL + i.toString(36).padStart(width, '0'));
  const legend: LegendMap = {};
  candidates.forEach((c, i) => {
    legend[tokens[i]] = c;
  });
  const body = seg.parts
    .map((part) =>
      typeof part === 'number' ? tokens[part] : part.split(SENTINEL).join(SENTINEL + SENTINEL)
    )
    .join('');
  return { body, legend };
}

/** Expand a CTON/2 body in one left-to-right pass; replaced text is never scanned again. */
function decodeLegend(body: string, legend: LegendMap): string {
  const tokens = Object.keys(legend);
  const width = tokens.length === 0 ? 0 : tokens[0].length - 1;
  const pattern = width === 0 ? /§(§)?/g : new RegExp(`§(§|[0-9a-z]{${width}})?`, 'g');
  return body.replace(pattern, (token: string, rest: string | undefined, offset: number) => {
    if (rest === SENTINEL) return SENTINEL;
    if (rest !== undefined && Object.hasOwn(legend, token)) return legend[token];
    throw new Error(`Corrupt CTON/2 body: unknown token "${token}" at offset ${offset}`);
  });
}

// ============================================================================
// Lossy normalization (level "aggressive" only)
// ============================================================================

/**
 * The ONLY lossy step of the compressor. light and medium never call it, so they restore
 * byte for byte; aggressive applies it before encoding, and -d then restores exactly the
 * normalized text. What each format loses here is listed in the help text.
 */
function normalizeAggressive(content: string, format: FileFormat): string {
  let text = content;
  switch (format) {
    case 'markdown':
      text = text.replace(/\n{3,}/g, '\n\n'); // runs of blank lines -> one blank line
      text = text.replace(/^[-*_]{3,}$/gm, '---'); // horizontal rules -> ---
      text = text.replace(/[ \t]+$/gm, ''); // trailing spaces and tabs
      text = text.replace(/<!--[\s\S]*?-->/g, ''); // HTML comments
      return text;
    case 'text':
    case 'log':
      text = text.replace(/\r\n/g, '\n'); // CRLF -> LF
      text = text.replace(/[ \t]+/g, ' '); // runs of spaces and tabs -> one space
      text = text.replace(/\n{3,}/g, '\n\n'); // runs of blank lines -> one blank line
      return text;
    case 'typescript':
    case 'javascript':
      text = text.replace(/(?<!:)\/\/(?!\/)[^\n]*/g, ''); // // comments (not ///, not after :)
      text = text.replace(/\/\*[\s\S]*?\*\//g, ''); // /* */ and /** */ comments
      text = text.replace(/[ \t]+$/gm, ''); // trailing spaces and tabs
      text = text.replace(/\n{3,}/g, '\n\n'); // runs of blank lines -> one blank line
      text = text.trim(); // leading and trailing whitespace of the file
      text = text.replace(/\s*{\s*/g, '{'); // whitespace around {
      text = text.replace(/\s*}\s*/g, '}'); // whitespace around }
      text = text.replace(/;\s+/g, ';'); // whitespace after ;
      return text;
    case 'xml':
    case 'html':
      text = text.replace(/<!--[\s\S]*?-->/g, ''); // comments
      text = text.replace(/>\s+</g, '><'); // whitespace between tags
      return text;
    default:
      // json, yaml, csv, tsv: nothing is discarded at any level.
      return text;
  }
}

// ============================================================================
// Legend candidates
// ============================================================================

const SUBSTRING_PARAMS: Record<
  CompressionLevel,
  { minLength: number; minOccurrences: number; maxSubstrings: number; keyMinLength: number }
> = {
  light: { minLength: 8, minOccurrences: 5, maxSubstrings: 10, keyMinLength: 6 },
  medium: { minLength: 6, minOccurrences: 4, maxSubstrings: 25, keyMinLength: 4 },
  aggressive: { minLength: 5, minOccurrences: 3, maxSubstrings: 50, keyMinLength: 3 },
};

/** Split one CSV/TSV line into cells (used only to pick legend candidates). */
function parseDelimitedLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (const char of line) {
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

/**
 * Strings worth a legend entry: repeated substrings for every format, plus the structural
 * names of a format (YAML keys, CSV headers and repeated values, XML tags, log timestamps and
 * levels). Every candidate goes through the same lossless encoder, so a candidate only
 * changes how much is saved, never what is restored.
 */
function legendCandidates(text: string, format: FileFormat, level: CompressionLevel): string[] {
  const p = SUBSTRING_PARAMS[level];
  const candidates = findRepeatedSubstrings(
    text,
    p.minLength,
    p.minOccurrences,
    p.maxSubstrings
  ).map((s) => s.substring);

  switch (format) {
    case 'yaml': {
      for (const match of text.matchAll(/^[ \t]*([a-zA-Z_][a-zA-Z0-9_]*)[ \t]*:/gm)) {
        if (match[1].length >= p.keyMinLength) candidates.push(`${match[1]}:`);
      }
      break;
    }
    case 'csv':
    case 'tsv': {
      const delimiter = format === 'csv' ? ',' : '\t';
      const lines = text.split(/\r?\n/).filter((l) => l.trim());
      if (lines.length > 0) {
        for (const col of parseDelimitedLine(lines[0], delimiter)) {
          if (col.length >= p.keyMinLength) candidates.push(col);
        }
      }
      if (level === 'aggressive') {
        const counts = new Map<string, number>();
        for (const line of lines.slice(1)) {
          for (const val of parseDelimitedLine(line, delimiter)) {
            counts.set(val, (counts.get(val) || 0) + 1);
          }
        }
        for (const [val, count] of counts) if (count >= 3 && val.length > 5) candidates.push(val);
      }
      break;
    }
    case 'xml':
    case 'html': {
      if (level === 'aggressive') {
        const tags = new Map<string, number>();
        for (const match of text.matchAll(/<\/?([a-zA-Z][a-zA-Z0-9_-]*)/g)) {
          tags.set(match[1], (tags.get(match[1]) || 0) + 1);
        }
        for (const [tag, count] of tags) {
          if (tag.length > 6 && count >= 2) candidates.push(`<${tag}`, `</${tag}>`);
        }
      }
      break;
    }
    case 'text':
    case 'log': {
      if (level === 'aggressive') {
        candidates.push(...(text.match(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z?/g) || []));
        candidates.push('ERROR', 'WARNING', 'WARN', 'INFO', 'DEBUG', 'TRACE');
      }
      break;
    }
    default:
      break;
  }
  return candidates;
}

// ============================================================================
// Compressors
// ============================================================================

/**
 * Throw unless the compressed text decompresses to `expected`. Every compressor ends with
 * this check, so a defect in the encoder fails the compression instead of writing a file
 * that cannot be restored.
 */
function verifyRoundTrip(compressed: string, format: FileFormat, expected: string): void {
  if (decompress(compressed, format) !== expected) {
    throw new Error(
      `internal error: the ${format} output does not decompress to its input; nothing was written`
    );
  }
}

/** Text formats: optional aggressive normalization, then the lossless legend encoding. */
class LegendCompressor implements Compressor {
  constructor(private readonly format: FileFormat) {}

  compress(content: string, level: CompressionLevel): CompressionResult {
    const text = level === 'aggressive' ? normalizeAggressive(content, this.format) : content;
    const { body, legend } = encodeLegend(text, legendCandidates(text, this.format, level));
    const { open, close } = headerSyntax(this.format);
    const compressed = `${open}${CTON_TAG} ${headerJson({ legend })}${close}\n${body}`;
    verifyRoundTrip(compressed, this.format, text);
    return { compressed, legend, stats: calculateStats(content, compressed) };
  }
}

interface JsonLayout {
  indent: string;
  eol: string;
  tail: string;
}

function renderJson(data: unknown, layout: JsonLayout): string {
  // JSON.stringify writes a line break only as layout: a break inside a string is escaped.
  return JSON.stringify(data, null, layout.indent).replace(/\n/g, layout.eol) + layout.tail;
}

/** The layout that reproduces `content` exactly from its parsed value, or null. */
function detectJsonLayout(content: string, data: unknown): JsonLayout | null {
  const eol = content.includes('\r\n') ? '\r\n' : '\n';
  const tail = /\s*$/.exec(content)![0];
  for (const indent of ['  ', '    ', '\t', '']) {
    const layout = { indent, eol, tail };
    if (renderJson(data, layout) === content) return layout;
  }
  return null;
}

/** Rebuild a parsed JSON value with its object keys renamed through `keyMap`. */
function renameKeys(value: unknown, keyMap: Map<string, string>): unknown {
  if (Array.isArray(value)) return value.map((item) => renameKeys(item, keyMap));
  if (isPlainObject(value)) {
    // A null-prototype object stores a "__proto__" key as an ordinary own key.
    const result: Record<string, unknown> = Object.create(null);
    for (const [key, item] of Object.entries(value)) {
      result[keyMap.get(key) ?? key] = renameKeys(item, keyMap);
    }
    return result;
  }
  return value;
}

class JSONCompressor implements Compressor {
  compress(content: string, level: CompressionLevel): CompressionResult {
    const structural = this.compressStructural(content, level);
    if (structural !== null && decompress(structural.compressed, 'json') === content) {
      return { ...structural, stats: calculateStats(content, structural.compressed) };
    }
    // Invalid JSON, or a layout JSON.stringify cannot reproduce (custom spacing, `1.0`,
    // `é` escapes, duplicate keys, ...): keep every byte with the lossless text encoding.
    return new LegendCompressor('json').compress(content, level);
  }

  private compressStructural(
    content: string,
    level: CompressionLevel
  ): { compressed: string; legend: LegendMap } | null {
    let data: unknown;
    try {
      data = JSON.parse(content);
    } catch {
      return null;
    }
    const layout = detectJsonLayout(content, data);
    if (layout === null) return null;

    const keyFrequency = new Map<string, number>();
    this.collectKeys(data, keyFrequency);
    // An abbreviation must not equal ANY key of the document: restoring renames every key
    // that equals an abbreviation.
    const taken = new Set(keyFrequency.keys());
    const minLength = SUBSTRING_PARAMS[level].keyMinLength;

    // Array-index keys are never renamed and never produced: either would reorder the object.
    const sortedKeys = [...keyFrequency.entries()]
      .filter(([key]) => key.length >= minLength && !isArrayIndexKey(key))
      .sort((a, b) => b[1] * b[0].length - a[1] * a[0].length);

    const keyMap = new Map<string, string>();
    const legend: LegendMap = Object.create(null);
    for (const [key, count] of sortedKeys) {
      const abbrev = generateAbbreviation(
        key,
        (a) => !taken.has(a) && !isArrayIndexKey(a) && a.length < key.length
      );
      if (abbrev === null) continue;
      const legendCost = JSON.stringify(abbrev).length + JSON.stringify(key).length + 2;
      if (count * (key.length - abbrev.length) <= legendCost) continue;
      keyMap.set(key, abbrev);
      legend[abbrev] = key;
      taken.add(abbrev);
    }

    const compressed = JSON.stringify({
      _cton: { v: 2, keys: legend, layout },
      data: renameKeys(data, keyMap),
    });
    return { compressed, legend };
  }

  private collectKeys(obj: unknown, freq: Map<string, number>): void {
    if (Array.isArray(obj)) {
      obj.forEach((item) => this.collectKeys(item, freq));
    } else if (isPlainObject(obj)) {
      for (const [key, value] of Object.entries(obj)) {
        freq.set(key, (freq.get(key) || 0) + 1);
        this.collectKeys(value, freq);
      }
    }
  }
}

// ============================================================================
// Decompression
// ============================================================================

/**
 * Restore a compressed file. CTON/2 files (header line, or JSON with `_cton`) are restored
 * exactly; anything else is read as the unversioned format of the earlier tool.
 */
function decompress(content: string, format: FileFormat): string {
  const header = parseHeader(content);
  if (header) return decodeLegend(header.body, header.legend);

  if (content.startsWith('{"_cton":')) {
    return decodeJsonStructural(JSON.parse(content));
  }

  return decompressLegacy(content, format);
}

function decodeJsonStructural(doc: unknown): string {
  const meta = isPlainObject(doc) ? doc._cton : undefined;
  if (!isPlainObject(meta) || meta.v !== 2) throw new Error('Corrupt CTON/2 JSON: bad _cton');
  const { keys, layout } = meta;
  if (
    !isPlainObject(keys) ||
    !Object.values(keys).every((v) => typeof v === 'string') ||
    !isPlainObject(layout) ||
    typeof layout.indent !== 'string' ||
    !/^(?: *|\t)$/.test(layout.indent) ||
    (layout.eol !== '\n' && layout.eol !== '\r\n') ||
    typeof layout.tail !== 'string' ||
    !/^\s*$/.test(layout.tail)
  ) {
    throw new Error('Corrupt CTON/2 JSON: bad keys or layout');
  }
  const keyMap = new Map(Object.entries(keys as LegendMap));
  return renderJson(renameKeys((doc as Record<string, unknown>).data, keyMap), {
    indent: layout.indent,
    eol: layout.eol,
    tail: layout.tail,
  });
}

// ----------------------------------------------------------------------------
// Unversioned (pre-CTON/2) format, read best effort
// ----------------------------------------------------------------------------
//
// The earlier tool wrote no version marker, abbreviated JSON/YAML/CSV keys with bare words and
// restored by replacing every legend token anywhere in the text, again and again, which
// corrupted the output (a 7 KB package.json came back as 9.4 MB). Its files are still read,
// but each abbreviation is undone where that tool put it, in one pass:
//   - JSON: keys of the parsed structure are renamed (the legend held only keys); the result
//     is printed with a 2-space indent, as that tool printed it;
//   - YAML: a key at the start of a line is renamed;
//   - CSV/TSV: a cell equal to a legend token is replaced;
//   - markdown/html/xml and text/log: `§N`/`@…` tokens are replaced in one pass, the longest
//     token first at each position.
// Whatever that tool discarded when it compressed (minified JSON layout, CSV quotes) cannot be
// recovered.

function replaceLegacyTokens(text: string, legend: LegendMap): string {
  const tokens = Object.keys(legend).sort((a, b) => b.length - a.length);
  if (tokens.length === 0) return text;
  const pattern = new RegExp(tokens.map(escapeRegExp).join('|'), 'g');
  return text.replace(pattern, (token) => legend[token]);
}

function decompressLegacy(content: string, format: FileFormat): string {
  const legend: LegendMap = Object.create(null);

  if (format === 'json') {
    let doc: unknown;
    try {
      doc = JSON.parse(content);
    } catch {
      return content; // not JSON: nothing to restore
    }
    if (!isPlainObject(doc) || !isPlainObject(doc._legend)) return content;
    const keyMap = new Map(
      Object.entries(doc._legend).filter((e): e is [string, string] => typeof e[1] === 'string')
    );
    const data: Record<string, unknown> = Object.create(null);
    for (const [key, value] of Object.entries(doc)) if (key !== '_legend') data[key] = value;
    return JSON.stringify(renameKeys(data, keyMap), null, 2);
  }

  if (format === 'markdown' || format === 'html' || format === 'xml') {
    // <!-- §: §0=value | §1=value -->
    const legendMatch = content.match(/<!--\s*§:\s*([^>]+)\s*-->\n?/);
    if (!legendMatch) return content;
    for (const entry of legendMatch[1].split(' | ')) {
      const eqIndex = entry.indexOf('=');
      if (eqIndex > 0) {
        const abbrev = entry.slice(0, eqIndex).trim();
        const value = entry.slice(eqIndex + 1); // not trimmed: spaces are part of the value
        if (abbrev && value) legend[abbrev] = value;
      }
    }
    const body =
      content.slice(0, legendMatch.index) +
      content.slice(legendMatch.index! + legendMatch[0].length);
    return replaceLegacyTokens(body, legend);
  }

  if (format === 'yaml') {
    const lines = content.split('\n');
    let i = 0;
    while (i < lines.length && lines[i].startsWith('#')) {
      const match = lines[i].match(/^#\s*(\S+):\s*(.+)$/);
      if (match) legend[match[1]] = match[2];
      i++;
    }
    if (lines[i] === '---') i++;
    return lines
      .slice(i)
      .map((line) =>
        line.replace(/^(\s*)([a-zA-Z_][a-zA-Z0-9_]*)\s*:/, (whole, indent: string, key: string) =>
          Object.hasOwn(legend, key) ? `${indent}${legend[key]}:` : whole
        )
      )
      .join('\n');
  }

  if (format === 'text' || format === 'log') {
    const legendMatch = content.match(/=== Legend ===\n([\s\S]*?)\n=+\n\n?/);
    if (!legendMatch) return content;
    for (const entry of legendMatch[1].split('\n')) {
      const [abbrev, ...valueParts] = entry.split(' = ');
      if (abbrev && valueParts.length > 0) legend[abbrev.trim()] = valueParts.join(' = ').trim();
    }
    const body =
      content.slice(0, legendMatch.index) +
      content.slice(legendMatch.index! + legendMatch[0].length);
    return replaceLegacyTokens(body, legend);
  }

  if (format === 'csv' || format === 'tsv') {
    const delimiter = format === 'csv' ? ',' : '\t';
    const dataLines: string[] = [];
    for (const line of content.split('\n')) {
      const match = line.match(/^#\s*(\S+)=(.+)$/);
      if (match) legend[match[1]] = match[2];
      else if (!line.startsWith('#')) dataLines.push(line);
    }
    return dataLines
      .map((line) =>
        line
          .split(delimiter)
          .map((cell) => (Object.hasOwn(legend, cell) ? legend[cell] : cell))
          .join(delimiter)
      )
      .join('\n');
  }

  // typescript/javascript: the earlier tool wrote no legend for code.
  return content;
}

/**
 * Find files matching a pattern (simple glob support).
 */
function findFiles(dir: string, pattern: string, recursive: boolean): string[] {
  const results: string[] = [];

  // Convert glob pattern to regex
  const regexPattern = pattern.replace(/\./g, '\\.').replace(/\*/g, '.*').replace(/\?/g, '.');
  const regex = new RegExp(`^${regexPattern}$`, 'i');

  function scan(currentDir: string): void {
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);

      if (entry.isDirectory()) {
        if (recursive && !entry.name.startsWith('.') && entry.name !== 'node_modules') {
          scan(fullPath);
        }
      } else if (entry.isFile()) {
        if (regex.test(entry.name)) {
          results.push(fullPath);
        }
      }
    }
  }

  scan(dir);
  return results;
}

/**
 * Process multiple files in batch mode.
 */
function processBatch(files: string[], options: CLIOptions): BatchResult[] {
  const results: BatchResult[] = [];

  for (const file of files) {
    try {
      const content = fs.readFileSync(file, 'utf8');
      const format = options.format === 'auto' ? detectFormat(file) : options.format;

      if (options.decompress) {
        const decompressed = decompress(content, format);
        const outputFile = file.replace('.compact', '');

        if (!options.dryRun) {
          fs.writeFileSync(outputFile, decompressed, 'utf8');
        }

        results.push({
          file,
          success: true,
          outputFile,
          stats: calculateStats(content, decompressed),
        });
      } else {
        const compressor = getCompressor(format);
        const result = compressor.compress(content, options.level);

        const ext = path.extname(file);
        const base = path.basename(file, ext);
        const dir = path.dirname(file);
        const outputFile = path.join(dir, `${base}.compact${ext}`);

        if (!options.dryRun) {
          fs.writeFileSync(outputFile, result.compressed, 'utf8');
        }

        results.push({
          file,
          success: true,
          outputFile,
          stats: result.stats,
        });
      }
    } catch (error) {
      results.push({
        file,
        success: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  return results;
}
// ============================================================================
// Format Detection & Compressor Factory
// ============================================================================

function detectFormat(filePath: string): FileFormat {
  const ext = path.extname(filePath).toLowerCase();

  const formatMap: Record<string, FileFormat> = {
    '.json': 'json',
    '.yaml': 'yaml',
    '.yml': 'yaml',
    '.md': 'markdown',
    '.markdown': 'markdown',
    '.csv': 'csv',
    '.tsv': 'tsv',
    '.txt': 'text',
    '.log': 'log',
    '.ts': 'typescript',
    '.tsx': 'typescript',
    '.js': 'javascript',
    '.jsx': 'javascript',
    '.mjs': 'javascript',
    '.cjs': 'javascript',
    '.xml': 'xml',
    '.html': 'html',
    '.htm': 'html',
    '.xhtml': 'html',
    '.svg': 'xml',
  };

  return formatMap[ext] || 'text';
}

function getCompressor(format: FileFormat): Compressor {
  return format === 'json' ? new JSONCompressor() : new LegendCompressor(format);
}

// ============================================================================
// CLI Interface
// ============================================================================

function parseArgs(args: string[]): CLIOptions {
  const options: CLIOptions = {
    input: '',
    inputs: [],
    output: '',
    format: 'auto',
    level: 'medium',
    includeLegend: true,
    showStats: true,
    dryRun: false,
    help: false,
    batch: false,
    decompress: false,
    recursive: false,
    pattern: '',
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg === '-h' || arg === '--help') {
      options.help = true;
    } else if (arg === '-o' || arg === '--output') {
      options.output = args[++i] || '';
    } else if (arg === '-f' || arg === '--format') {
      options.format = (args[++i] || 'auto') as FileFormat | 'auto';
    } else if (arg === '-l' || arg === '--level') {
      options.level = (args[++i] || 'medium') as CompressionLevel;
    } else if (arg === '--no-legend') {
      options.includeLegend = false;
    } else if (arg === '--no-stats') {
      options.showStats = false;
    } else if (arg === '--dry-run') {
      options.dryRun = true;
    } else if (arg === '-b' || arg === '--batch') {
      options.batch = true;
    } else if (arg === '-d' || arg === '--decompress') {
      options.decompress = true;
    } else if (arg === '-r' || arg === '--recursive') {
      options.recursive = true;
    } else if (arg === '-p' || arg === '--pattern') {
      options.pattern = args[++i] || '*.json';
    } else if (!arg.startsWith('-')) {
      if (!options.input) {
        options.input = arg;
      }
      options.inputs.push(arg);
    }
  }

  return options;
}

function printHelp(): void {
  console.log(`
CTON Context Compressor v3.0.0
Compresses files for LLM context windows using format-specific strategies.
Supports compression, decompression, and batch processing.

Usage:
  compress-for-context <input> [options]
  compress-for-context -b -p "*.json" [options]            # Batch mode
  (from source: bun tools/compress-for-context/compress-for-context.ts ...)

Arguments:
  <input>              Input file(s) to compress (multiple files for batch)

Options:
  -o, --output <file>  Output file (default: input.compact.ext)
  -f, --format <fmt>   Force format: json|yaml|markdown|csv|tsv|text|log|typescript|javascript|xml|html
                       (default: auto-detect from extension)
  -l, --level <lvl>    Compression level: light|medium|aggressive (default: medium)
  --no-legend          Accepted for compatibility; has no effect (-d needs the legend)
  --no-stats           Don't show compression statistics
  --dry-run            Preview compression without writing file
  -h, --help           Show this help message

Batch Options:
  -b, --batch          Enable batch mode (process multiple files)
  -p, --pattern <pat>  File pattern for batch mode (e.g., "*.json", "*.md")
  -r, --recursive      Search directories recursively in batch mode

Decompress Options:
  -d, --decompress     Decompress/restore a .compact file to original

Compression Levels:
  light       Fewest legend entries. Lossless: -d restores the input byte for byte.
  medium      More legend entries (default). Lossless: -d restores the input byte for byte.
  aggressive  Most legend entries, plus the lossy steps below. -d restores the input
              AFTER those steps, exactly; what they removed cannot be restored.

Lossy steps (aggressive only):
  markdown     runs of blank lines -> one; ---/***/___ rules -> ---;
               trailing spaces/tabs (also markdown hard line breaks); HTML comments
  text, log    CRLF -> LF; runs of spaces/tabs -> one space; runs of blank lines -> one
  ts, js       all comments (also comment-like text inside strings); trailing spaces/tabs;
               runs of blank lines -> one; leading/trailing whitespace of the file;
               whitespace around { } and after ; (also inside strings)
  xml, html    comments; whitespace between tags
  json, yaml, csv, tsv  none: lossless at every level

Round trip:
  Every output starts with a CTON/2 header line holding the legend (JSON whose layout
  JSON.stringify reproduces stays JSON, with the legend in "_cton"). Legend tokens are
  § plus a fixed number of base-36 digits; a literal § of the input is written
  as §§. -d expands the tokens in one pass, and JSON keys are renamed in the
  parsed structure, never in values. Compression checks that -d restores its input before
  it writes anything. Files of the earlier, unversioned format are still read (best effort).

Examples:
  # Single file compression
  compress-for-context data.json
  compress-for-context README.md -l aggressive
  compress-for-context log.txt -o log.min.txt --dry-run

  # Batch compression
  compress-for-context -b -p "*.json" ./src        # All JSON in ./src
  compress-for-context -b -r -p "*.md" ./docs      # Recursive markdown

  # Decompression
  compress-for-context -d data.compact.json        # Restore original
  compress-for-context -d -b -p "*.compact.json"   # Batch decompress

Supported Formats:
  JSON (.json)           Key abbreviation, minification (layout recorded, restored exactly)
  YAML (.yaml, .yml)     Key and substring legend
  Markdown (.md)         Substring legend
  CSV/TSV (.csv, .tsv)   Header/value legend
  Text/Log (.txt, .log)  Phrase legend, timestamp and log-level legend (aggressive)
  Code (.ts, .js)        Substring legend
  XML/HTML (.xml, .html) Substring legend, tag legend (aggressive)
`);
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function printStats(stats: CompressionStats): void {
  console.log('\n=== Compression Statistics ===');
  console.log(`Original size:     ${formatBytes(stats.originalSize)}`);
  console.log(`Compressed size:   ${formatBytes(stats.compressedSize)}`);
  console.log(`Size reduction:    ${((1 - stats.compressionRatio) * 100).toFixed(1)}%`);
  console.log('');
  console.log(`Est. tokens before: ${stats.estimatedTokensBefore.toLocaleString()}`);
  console.log(`Est. tokens after:  ${stats.estimatedTokensAfter.toLocaleString()}`);
  console.log(
    `Token savings:      ${stats.tokenSavings.toLocaleString()} (${stats.tokenSavingsPercent.toFixed(1)}%)`
  );
  console.log('==============================\n');
}

// ============================================================================
// Main
// ============================================================================

function printBatchSummary(results: BatchResult[]): void {
  const successful = results.filter((r) => r.success);
  const failed = results.filter((r) => !r.success);

  console.log('\n=== Batch Processing Summary ===');
  console.log(`Total files:    ${results.length}`);
  console.log(`Successful:     ${successful.length}`);
  console.log(`Failed:         ${failed.length}`);

  if (successful.length > 0) {
    const totalOriginal = successful.reduce((sum, r) => sum + (r.stats?.originalSize || 0), 0);
    const totalCompressed = successful.reduce((sum, r) => sum + (r.stats?.compressedSize || 0), 0);
    const totalTokensBefore = successful.reduce(
      (sum, r) => sum + (r.stats?.estimatedTokensBefore || 0),
      0
    );
    const totalTokensAfter = successful.reduce(
      (sum, r) => sum + (r.stats?.estimatedTokensAfter || 0),
      0
    );

    console.log('');
    console.log(`Total original:   ${formatBytes(totalOriginal)}`);
    console.log(`Total compressed: ${formatBytes(totalCompressed)}`);
    console.log(`Overall savings:  ${((1 - totalCompressed / totalOriginal) * 100).toFixed(1)}%`);
    console.log('');
    console.log(`Total tokens before: ${totalTokensBefore.toLocaleString()}`);
    console.log(`Total tokens after:  ${totalTokensAfter.toLocaleString()}`);
    console.log(`Total token savings: ${(totalTokensBefore - totalTokensAfter).toLocaleString()}`);
  }

  if (failed.length > 0) {
    console.log('\nFailed files:');
    for (const f of failed) {
      console.log(`  ${f.file}: ${f.error}`);
    }
  }

  console.log('================================\n');
}

function main(): void {
  const args = process.argv.slice(2);
  const options = parseArgs(args);

  if (options.help) {
    printHelp();
    process.exit(0);
  }

  // Handle batch mode
  if (options.batch) {
    let files: string[] = [];

    if (options.pattern) {
      // Find files matching pattern in the input directory (or current dir)
      const searchDir = options.input || '.';
      if (!fs.existsSync(searchDir)) {
        console.error(`Error: Directory not found: ${searchDir}`);
        process.exit(1);
      }
      files = findFiles(searchDir, options.pattern, options.recursive);
      console.log(
        `Found ${files.length} files matching "${options.pattern}"${options.recursive ? ' (recursive)' : ''}`
      );
    } else if (options.inputs.length > 0) {
      // Use explicitly provided files
      files = options.inputs.filter((f) => fs.existsSync(f));
      if (files.length !== options.inputs.length) {
        const missing = options.inputs.filter((f) => !fs.existsSync(f));
        console.warn(`Warning: ${missing.length} file(s) not found: ${missing.join(', ')}`);
      }
    }

    if (files.length === 0) {
      console.error(
        'Error: No files to process. Use -p to specify a pattern or provide file arguments.'
      );
      process.exit(1);
    }

    const mode = options.decompress ? 'Decompressing' : 'Compressing';
    console.log(`\n${mode} ${files.length} file(s)...\n`);

    const results = processBatch(files, options);

    // Print individual results
    for (const result of results) {
      if (result.success) {
        const savings = result.stats
          ? `(${((1 - result.stats.compressionRatio) * 100).toFixed(1)}%)`
          : '';
        console.log(`✓ ${result.file} → ${result.outputFile} ${savings}`);
      } else {
        console.log(`✗ ${result.file}: ${result.error}`);
      }
    }

    if (options.showStats) {
      printBatchSummary(results);
    }

    process.exit(results.some((r) => !r.success) ? 1 : 0);
  }

  // Single file mode
  if (!options.input) {
    printHelp();
    process.exit(1);
  }

  // Validate input file
  if (!fs.existsSync(options.input)) {
    console.error(`Error: Input file not found: ${options.input}`);
    process.exit(1);
  }

  // Detect format
  const format = options.format === 'auto' ? detectFormat(options.input) : options.format;

  // Handle decompress mode
  if (options.decompress) {
    const content = fs.readFileSync(options.input, 'utf8');

    // Generate output filename (remove .compact)
    if (!options.output) {
      options.output = options.input.replace('.compact', '');
      if (options.output === options.input) {
        // No .compact in name, add .restored
        const ext = path.extname(options.input);
        const base = path.basename(options.input, ext);
        const dir = path.dirname(options.input);
        options.output = path.join(dir, `${base}.restored${ext}`);
      }
    }

    console.log(`Decompressing: ${options.input}`);
    console.log(`Format: ${format}`);

    const decompressed = decompress(content, format);
    const stats = calculateStats(content, decompressed);

    if (options.showStats) {
      console.log('\n=== Decompression Statistics ===');
      console.log(`Compressed size:   ${formatBytes(stats.originalSize)}`);
      console.log(`Restored size:     ${formatBytes(stats.compressedSize)}`);
      console.log(`Size increase:     ${((stats.compressionRatio - 1) * 100).toFixed(1)}%`);
      console.log('================================\n');
    }

    if (!options.dryRun) {
      fs.writeFileSync(options.output, decompressed, 'utf8');
      console.log(`Output written to: ${options.output}`);
    } else {
      console.log('Dry run - no file written');
      console.log('\n--- Preview (first 500 chars) ---');
      console.log(decompressed.slice(0, 500));
      if (decompressed.length > 500) {
        console.log('...');
      }
      console.log('--- End preview ---');
    }

    process.exit(0);
  }

  // Standard compression mode
  // Generate output filename
  if (!options.output) {
    const ext = path.extname(options.input);
    const base = path.basename(options.input, ext);
    const dir = path.dirname(options.input);
    options.output = path.join(dir, `${base}.compact${ext}`);
  }

  // Read input
  const content = fs.readFileSync(options.input, 'utf8');

  // Get compressor and compress
  const compressor = getCompressor(format);

  console.log(`Compressing: ${options.input}`);
  console.log(`Format: ${format}`);
  console.log(`Level: ${options.level}`);

  const result = compressor.compress(content, options.level);

  // Show stats
  if (options.showStats) {
    printStats(result.stats);
  }

  // Write output
  if (!options.dryRun) {
    fs.writeFileSync(options.output, result.compressed, 'utf8');
    console.log(`Output written to: ${options.output}`);
  } else {
    console.log('Dry run - no file written');
    console.log('\n--- Preview (first 500 chars) ---');
    console.log(result.compressed.slice(0, 500));
    if (result.compressed.length > 500) {
      console.log('...');
    }
    console.log('--- End preview ---');
  }
}

main();
