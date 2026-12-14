#!/usr/bin/env node
/**
 * chunker - Split large files into editable sections
 *
 * Usage:
 *   chunker split <file> [options]       - Split file into chunks
 *   chunker merge <manifest.json>        - Merge chunks back together
 *   chunker status <manifest.json>       - Show chunk status
 *
 * The chunks are verbatim slices of the source, so merging unedited chunks restores the
 * source byte for byte (line endings and the final newline included).
 *
 * Options:
 *   -o, --output <dir>     Output directory for chunks (default: <file>_chunks/)
 *   -l, --level <n>        Split at heading level n (default: 2 for markdown)
 *   -m, --max-lines <n>    Max lines per chunk before warning (default: 500)
 *   -t, --type <type>      File type: auto, markdown, json, typescript (default: auto)
 *   --dry-run              Show what would be done without writing files
 *   -h, --help             Show this help message
 */

import * as fs from 'fs';
import * as path from 'path';

type FileType = 'markdown' | 'json' | 'typescript';

interface ChunkInfo {
  index: number;
  filename: string;
  title: string;
  level: number;
  startLine: number;
  endLine: number;
  lineCount: number;
  hash: string;
  modified: boolean;
}

interface Manifest {
  version: string;
  sourceFile: string;
  sourceHash: string;
  createdAt: string;
  fileType: FileType;
  splitLevel: number;
  chunks: ChunkInfo[];
}

interface Section {
  title: string;
  level: number;
  content: string;
  startLine: number;
  endLine: number;
}

// Simple hash function for change detection
function simpleHash(content: string): string {
  let hash = 0;
  for (let i = 0; i < content.length; i++) {
    const char = content.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(16).padStart(8, '0');
}

/**
 * Manifest version written by split. 1.2.0: chunks are verbatim slices of the source (line
 * endings kept), and merge concatenates them with nothing added. Manifests before 1.2.0 were
 * written by a splitter that normalized line endings and dropped text between sections;
 * merge still reads them the way it did then (chunks joined with "\n", JSON chunks merged as
 * objects).
 */
const MANIFEST_VERSION = '1.2.0';

/** Does this manifest version store verbatim slices (1.2.0 and later)? */
function isVerbatimManifest(version: string | undefined): boolean {
  const [major, minor] = (version ?? '0.0.0').split('.').map((n) => parseInt(n, 10) || 0);
  return major > 1 || (major === 1 && minor >= 2);
}

// Detect file type from extension
function detectFileType(filePath: string): FileType {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case '.md':
    case '.markdown':
      return 'markdown';
    case '.json':
      return 'json';
    case '.ts':
    case '.tsx':
    case '.js':
    case '.jsx':
    case '.mjs':
    case '.cjs':
      return 'typescript';
    default:
      return 'markdown'; // Default fallback
  }
}

// Get file extension for chunks based on file type
function getChunkExtension(fileType: FileType): string {
  switch (fileType) {
    case 'markdown':
      return '.md';
    case 'json':
      return '.json';
    case 'typescript':
      return '.ts';
  }
}

// ============================================================================
// SECTIONS: a partition of the source text
// ============================================================================
//
// Every parser below only decides WHERE sections start. The sections are then the slices of
// the source text between consecutive starts, so every character (line endings included,
// CRLF or LF, and the presence or absence of a final newline) lands in exactly one chunk, and
// merging is plain concatenation. Text a parser does not recognise (blank lines, comments,
// top-level statements) stays in the section before it, or in a `_preamble` section when it
// precedes the first start.

interface Line {
  start: number; // offset of the first character
  end: number; // offset after the line break (or the end of the text)
  text: string; // the line without its line break
}

interface SectionStart {
  offset: number;
  title: string;
  level: number;
}

/** Split into lines, keeping each line's offsets; `\r\n`, `\n` and a lone `\r` end a line. */
function splitLines(content: string): Line[] {
  const lines: Line[] = [];
  const lineBreak = /\r\n|\r|\n/g;
  let start = 0;
  let match: RegExpExecArray | null;
  while ((match = lineBreak.exec(content)) !== null) {
    const end = match.index + match[0].length;
    lines.push({ start, end, text: content.slice(start, match.index) });
    start = end;
  }
  if (start < content.length || lines.length === 0) {
    lines.push({ start, end: content.length, text: content.slice(start) });
  }
  return lines;
}

/** 1-based number of the line that holds `offset`. */
function lineNumberAt(lines: Line[], offset: number): number {
  let lo = 0;
  let hi = lines.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (lines[mid].start <= offset) lo = mid;
    else hi = mid - 1;
  }
  return lo + 1;
}

/** Number of lines in a chunk: its line breaks, plus a last line without one. */
function countLines(text: string): number {
  const breaks = (text.match(/\r\n|\r|\n/g) || []).length;
  return breaks + (text === '' || /[\r\n]$/.test(text) ? 0 : 1);
}

/** Turn section starts into sections that cover `content` exactly once, in order. */
function sectionsFromStarts(
  content: string,
  lines: Line[],
  starts: SectionStart[],
  emptyTitle: string
): Section[] {
  const sorted = starts
    .filter((s) => s.offset >= 0 && s.offset <= content.length)
    .sort((a, b) => a.offset - b.offset)
    .filter((s, i, all) => i === 0 || s.offset !== all[i - 1].offset);
  if (sorted.length === 0) {
    sorted.push({ offset: 0, title: emptyTitle, level: 0 });
  } else if (sorted[0].offset > 0) {
    sorted.unshift({ offset: 0, title: '_preamble', level: 0 });
  }

  const sections: Section[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const start = sorted[i].offset;
    const end = i + 1 < sorted.length ? sorted[i + 1].offset : content.length;
    if (end === start && sorted.length > 1) continue; // an empty slice at the very end
    sections.push({
      title: sorted[i].title,
      level: sorted[i].level,
      content: content.slice(start, end),
      startLine: lineNumberAt(lines, start),
      endLine: end === start ? lineNumberAt(lines, start) : lineNumberAt(lines, end - 1),
    });
  }
  return sections;
}

// ============================================================================
// MARKDOWN PARSER
// ============================================================================

function parseMarkdownSections(content: string, splitLevel: number): Section[] {
  const lines = splitLines(content);
  const headingRegex = new RegExp(`^(#{1,${splitLevel}})\\s+(.+)$`);
  const starts: SectionStart[] = [];

  let i = 0;
  // YAML front matter: its `# ...` lines are comments, not headings.
  if (lines[0].text === '---') {
    for (i = 1; i < lines.length; i++) {
      if (lines[i].text === '---' || lines[i].text === '...') {
        i++;
        break;
      }
    }
  }

  // A `#` line inside a fenced code block is code, not a heading.
  let fence: { char: string; length: number } | null = null;
  for (; i < lines.length; i++) {
    const text = lines[i].text;
    const fenceMatch = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(text);
    if (fence) {
      if (
        fenceMatch &&
        fenceMatch[1][0] === fence.char &&
        fenceMatch[1].length >= fence.length &&
        fenceMatch[2].trim() === ''
      ) {
        fence = null;
      }
      continue;
    }
    if (fenceMatch && !(fenceMatch[1][0] === '`' && fenceMatch[2].includes('`'))) {
      fence = { char: fenceMatch[1][0], length: fenceMatch[1].length };
      continue;
    }

    const match = text.match(headingRegex);
    if (match) {
      starts.push({ offset: lines[i].start, title: match[2].trim(), level: match[1].length });
    }
  }

  return sectionsFromStarts(content, lines, starts, '_content');
}

// ============================================================================
// JSON PARSER
// ============================================================================

/** Offset just after the JSON string that starts at `i` (a `"`). */
function skipJsonString(content: string, i: number): number {
  for (i++; i < content.length; i++) {
    if (content[i] === '\\') i++;
    else if (content[i] === '"') return i + 1;
  }
  return i;
}

/** Offset just after the JSON value that starts at `i` (the text is valid JSON). */
function skipJsonValue(content: string, i: number): number {
  if (content[i] === '"') return skipJsonString(content, i);
  if (content[i] === '{' || content[i] === '[') {
    let depth = 0;
    while (i < content.length) {
      const c = content[i];
      if (c === '"') {
        i = skipJsonString(content, i);
        continue;
      }
      if (c === '{' || c === '[') depth++;
      else if (c === '}' || c === ']') depth--;
      i++;
      if (depth === 0) return i;
    }
    return i;
  }
  while (i < content.length && !/[\s,}\]]/.test(content[i])) i++;
  return i;
}

function skipJsonWhitespace(content: string, i: number): number {
  while (i < content.length && /[ \t\r\n]/.test(content[i])) i++;
  return i;
}

/**
 * Split a JSON object at its top-level members. Each chunk is the verbatim slice of the
 * source: the first one also holds the opening `{`, the last one the closing `}` and what
 * follows it. A member that starts a line starts its chunk at that line; in minified JSON a
 * chunk starts right after the comma. Chunks are therefore fragments, not JSON documents.
 */
function parseJsonSections(content: string): Section[] {
  const lines = splitLines(content);
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    return sectionsFromStarts(content, lines, [], '_invalid_json');
  }
  if (Array.isArray(parsed)) return sectionsFromStarts(content, lines, [], '_array');
  if (parsed === null || typeof parsed !== 'object') {
    return sectionsFromStarts(content, lines, [], '_content');
  }

  const starts: SectionStart[] = [];
  let i = skipJsonWhitespace(content, 0) + 1; // past the opening {
  let memberStart = 0; // the first member's chunk also holds the {
  for (;;) {
    i = skipJsonWhitespace(content, i);
    if (content[i] !== '"') break; // } of an empty object
    const keyEnd = skipJsonString(content, i);
    starts.push({ offset: memberStart, title: JSON.parse(content.slice(i, keyEnd)), level: 1 });
    i = skipJsonWhitespace(content, keyEnd) + 1; // past the :
    i = skipJsonValue(content, skipJsonWhitespace(content, i));
    i = skipJsonWhitespace(content, i);
    if (content[i] !== ',') break;
    i++;
    memberStart = i;
    const rest = /^[ \t]*(?:\r\n|\r|\n)/.exec(content.slice(i));
    if (rest) memberStart = i + rest[0].length;
  }

  return sectionsFromStarts(content, lines, starts, '_content');
}

// Merge JSON chunks of a manifest older than 1.2.0 (chunks were whole re-serialised objects)
function mergeJsonChunks(chunks: string[]): string {
  const merged: Record<string, unknown> = {};

  for (const chunk of chunks) {
    try {
      const parsed = JSON.parse(chunk);
      if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
        Object.assign(merged, parsed);
      }
    } catch {
      // Skip invalid JSON chunks
      console.error('Warning: Skipping invalid JSON chunk');
    }
  }

  return JSON.stringify(merged, null, 2);
}

// ============================================================================
// TYPESCRIPT PARSER
// ============================================================================

interface LineState {
  depth: number; // open ( [ { at the start of the line
  inCode: boolean; // false when the line starts inside a comment, string or template
}

const REGEX_KEYWORDS = new Set([
  'return',
  'typeof',
  'instanceof',
  'in',
  'of',
  'new',
  'delete',
  'void',
  'throw',
  'case',
  'do',
  'else',
  'yield',
  'await',
]);

/**
 * Lex the whole file once and record, for each line, the bracket depth and whether the line
 * starts in code. Strings, template literals (with nested `${}`), comments and regular
 * expression literals are skipped, so their brackets are not counted.
 */
function scanTypeScriptLines(content: string, lines: Line[]): LineState[] {
  const states: LineState[] = [];
  type Mode = 'code' | 'line' | 'block' | 'single' | 'double' | 'template' | 'regex';
  let mode: Mode = 'code';
  let depth = 0;
  const templateDepths: number[] = []; // depth at which each open `${` returns to its template
  let inRegexClass = false;
  let prevSignificant = ''; // last non-space code character
  let word = ''; // identifier that ends at prevSignificant
  let lineIndex = 0;

  for (let i = 0; i <= content.length; i++) {
    while (lineIndex < lines.length && lines[lineIndex].start <= i) {
      states.push({ depth, inCode: mode === 'code' });
      lineIndex++;
    }
    if (i === content.length) break;
    const c = content[i];
    const next = content[i + 1];
    const isBreak = c === '\n' || c === '\r';

    switch (mode) {
      case 'line':
        if (isBreak) mode = 'code';
        continue;
      case 'block':
        if (c === '*' && next === '/') {
          mode = 'code';
          i++;
        }
        continue;
      case 'single':
      case 'double':
        if (c === '\\') i++;
        else if (c === (mode === 'single' ? "'" : '"') || isBreak) mode = 'code';
        if (mode === 'code') {
          prevSignificant = 'a';
          word = '';
        }
        continue;
      case 'template':
        if (c === '\\') i++;
        else if (c === '`') {
          mode = 'code';
          prevSignificant = 'a';
          word = '';
        } else if (c === '$' && next === '{') {
          templateDepths.push(depth);
          depth++;
          i++;
          mode = 'code';
          prevSignificant = '{';
          word = '';
        }
        continue;
      case 'regex':
        if (c === '\\') i++;
        else if (c === '[') inRegexClass = true;
        else if (c === ']') inRegexClass = false;
        else if ((c === '/' && !inRegexClass) || isBreak) {
          mode = 'code';
          inRegexClass = false;
          prevSignificant = 'a';
          word = '';
        }
        continue;
      case 'code':
        break;
    }

    if (/\s/.test(c)) continue;
    if (c === '/' && next === '/') {
      mode = 'line';
      i++;
      continue;
    }
    if (c === '/' && next === '*') {
      mode = 'block';
      i++;
      continue;
    }
    if (c === '/') {
      const afterValue = /[\w$)\]}]/.test(prevSignificant) && !REGEX_KEYWORDS.has(word);
      if (!afterValue) {
        mode = 'regex';
        continue;
      }
    }
    if (c === "'") mode = 'single';
    else if (c === '"') mode = 'double';
    else if (c === '`') mode = 'template';
    else if (c === '{' || c === '(' || c === '[') depth++;
    else if (c === '}' || c === ')' || c === ']') {
      depth = Math.max(0, depth - 1);
      if (
        c === '}' &&
        templateDepths.length > 0 &&
        templateDepths[templateDepths.length - 1] === depth
      ) {
        templateDepths.pop();
        mode = 'template';
        continue;
      }
    }
    word = /[\w$]/.test(c) ? (/[\w$]/.test(prevSignificant) ? word + c : c) : '';
    prevSignificant = c;
  }
  return states;
}

const TS_DECLARATION =
  /^(?:export\s+)?(?:default\s+)?(?:declare\s+)?(?:abstract\s+)?(?:async\s+)?(function\*?|class|interface|type|enum|namespace|module|const|let|var)\s+([A-Za-z_$][\w$]*)/;
const TS_ARROW_FUNCTION =
  /^(?:export\s+)?const\s+[A-Za-z_$][\w$]*\s*(?::[^=]+)?=\s*(?:async\s+)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*(?::[^=]+)?=>/;
const TS_CLASS_MEMBER =
  /^\s+(?:(?:public|private|protected|static|async|readonly|override|abstract|declare)\s+)*(?:get\s+|set\s+|\*\s*)?(#?[A-Za-z_$][\w$]*)\s*[<(]/;

/** Title and level of a top-level line that starts a section, or null. */
function classifyTopLevelLine(text: string): { title: string; level: number; kind: string } | null {
  if (/^import(?:\s|[{*'"])/.test(text)) return { title: '_imports', level: 0, kind: 'import' };
  if (/^export\s*(?:type\s*)?[*{]/.test(text)) {
    return { title: '_exports', level: 0, kind: 'export-list' };
  }

  const match = TS_DECLARATION.exec(text);
  if (match) {
    const kind = match[1].replace('*', '');
    const name = match[2];
    switch (kind) {
      case 'function':
        return { title: `function:${name}`, level: 1, kind };
      case 'class':
        return { title: `class:${name}`, level: 1, kind };
      case 'namespace':
      case 'module':
        return { title: `namespace:${name}`, level: 1, kind: 'namespace' };
      case 'interface':
      case 'type':
      case 'enum':
        return { title: `${kind}:${name}`, level: 2, kind };
      default: // const, let, var
        if (kind === 'const' && TS_ARROW_FUNCTION.test(text)) {
          return { title: `function:${name}`, level: 1, kind: 'function' };
        }
        return { title: `${kind}:${name}`, level: 2, kind };
    }
  }
  if (/^export\s+default\b/.test(text))
    return { title: 'export:default', level: 1, kind: 'export' };
  if (/^export\b/.test(text)) return { title: '_export', level: 1, kind: 'export' };
  return null;
}

/**
 * Split TypeScript/JavaScript at top-level declarations (imports and `export … from` lists
 * grouped), and a class at its methods. A comment or decorator block directly above a
 * declaration (no blank line between) starts that declaration's section.
 */
function parseTypeScriptSections(content: string): Section[] {
  const lines = splitLines(content);
  const states = scanTypeScriptLines(content, lines);
  const starts: SectionStart[] = [];
  let lastStartLine = -1;
  let lastKind = '';
  let currentClass: string | null = null;

  const isAttachable = (index: number): boolean => {
    const trimmed = lines[index].text.trim();
    if (trimmed === '') return false;
    if (!states[index].inCode) return true; // inside a /* */ or /** */ block
    return trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('@');
  };

  const addStart = (index: number, title: string, level: number, kind: string) => {
    let first = index;
    while (first - 1 > lastStartLine && isAttachable(first - 1)) first--;
    starts.push({ offset: lines[first].start, title, level });
    lastStartLine = index;
    lastKind = kind;
  };

  for (let i = 0; i < lines.length; i++) {
    const { depth, inCode } = states[i];
    const text = lines[i].text;
    if (!inCode) continue;

    if (depth === 0) currentClass = null;

    if (currentClass !== null && depth === 1) {
      const member = TS_CLASS_MEMBER.exec(text);
      if (member && !/^\s*(?:if|for|while|switch|catch|return|function)\b/.test(text)) {
        addStart(i, `class:${currentClass}.${member[1]}`, 2, 'method');
      }
      continue;
    }

    if (depth !== 0 || /^\s/.test(text)) continue;
    const found = classifyTopLevelLine(text);
    if (!found) continue;
    // Consecutive imports, and consecutive `export … from` lists, share one section.
    if ((found.kind === 'import' || found.kind === 'export-list') && lastKind === found.kind) {
      lastStartLine = i;
      continue;
    }
    addStart(i, found.title, found.level, found.kind);
    if (found.kind === 'class') currentClass = found.title.slice('class:'.length);
  }

  return sectionsFromStarts(content, lines, starts, '_content');
}

// ============================================================================
// FILENAME GENERATION
// ============================================================================

function sanitizeFilename(title: string, index: number, fileType: FileType): string {
  const ext = getChunkExtension(fileType);
  const safe = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .substring(0, 50);
  return `${String(index).padStart(3, '0')}-${safe || 'section'}${ext}`;
}

// ============================================================================
// SPLIT COMMAND
// ============================================================================

function splitFile(
  inputFile: string,
  options: { output?: string; level?: number; maxLines?: number; type?: string; dryRun?: boolean }
) {
  const maxLines = options.maxLines ?? 500;
  const dryRun = options.dryRun ?? false;

  // Resolve paths
  const absoluteInput = path.resolve(inputFile);
  if (!fs.existsSync(absoluteInput)) {
    console.error(`Error: File not found: ${absoluteInput}`);
    process.exit(1);
  }

  // Detect or use specified file type
  const fileType: FileType =
    options.type && options.type !== 'auto'
      ? (options.type as FileType)
      : detectFileType(absoluteInput);

  const splitLevel = options.level ?? (fileType === 'markdown' ? 2 : 1);

  const raw = fs.readFileSync(absoluteInput);
  const content = raw.toString('utf-8');
  // Chunks are written as UTF-8; a file that is not valid UTF-8 would not survive that.
  if (!Buffer.from(content, 'utf-8').equals(raw)) {
    console.error(`Error: ${absoluteInput} is not valid UTF-8; it cannot be split losslessly.`);
    process.exit(1);
  }
  const sourceHash = simpleHash(content);

  // Determine output directory
  const ext = path.extname(inputFile);
  const baseName = path.basename(inputFile, ext);
  const outputDir = options.output
    ? path.resolve(options.output)
    : path.join(path.dirname(absoluteInput), `${baseName}_chunks`);

  console.log(`\nchunker - Splitting File`);
  console.log(`${'='.repeat(50)}`);
  console.log(`Source:      ${absoluteInput}`);
  console.log(`Output:      ${outputDir}`);
  console.log(`File Type:   ${fileType}`);
  if (fileType === 'markdown') {
    console.log(`Split Level: h${splitLevel} (${'#'.repeat(splitLevel)})`);
  }
  console.log(`Max Lines:   ${maxLines}`);
  console.log(`Dry Run:     ${dryRun}`);
  console.log();

  // Parse sections based on file type
  let sections: Section[];
  switch (fileType) {
    case 'markdown':
      sections = parseMarkdownSections(content, splitLevel);
      break;
    case 'json':
      sections = parseJsonSections(content);
      break;
    case 'typescript':
      sections = parseTypeScriptSections(content);
      break;
    default:
      sections = parseMarkdownSections(content, splitLevel);
  }

  // The sections are a partition of the source, so merge (concatenation) restores it exactly.
  if (sections.map((s) => s.content).join('') !== content) {
    console.error('Internal error: the sections do not reproduce the source; nothing was written.');
    process.exit(1);
  }

  console.log(`Found ${sections.length} section(s):\n`);

  // Build chunks
  const chunks: ChunkInfo[] = [];

  for (let i = 0; i < sections.length; i++) {
    const section = sections[i];
    const filename = sanitizeFilename(section.title, i + 1, fileType);
    const lineCount = countLines(section.content);

    const chunk: ChunkInfo = {
      index: i + 1,
      filename: filename,
      title: section.title,
      level: section.level,
      startLine: section.startLine,
      endLine: section.endLine,
      lineCount: lineCount,
      hash: simpleHash(section.content),
      modified: false,
    };

    chunks.push(chunk);

    const levelIndicator =
      fileType === 'markdown'
        ? section.level > 0
          ? `h${section.level}`
          : 'pre'
        : section.level === 0
          ? 'meta'
          : section.level === 1
            ? 'decl'
            : section.level === 2
              ? 'type'
              : 'meth';
    const sizeWarning = lineCount > maxLines ? ' [LARGE]' : '';
    const warningColor = lineCount > maxLines ? '⚠️ ' : '';
    console.log(
      `  ${String(i + 1).padStart(2)}. [${levelIndicator.padEnd(4)}] ${section.title.substring(0, 40).padEnd(40)} ${String(lineCount).padStart(4)} lines${sizeWarning ? ' ' + warningColor + sizeWarning : ''}`
    );

    // Write chunk file
    if (!dryRun) {
      if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
      }
      const chunkPath = path.join(outputDir, filename);
      fs.writeFileSync(chunkPath, section.content, 'utf-8');
    }
  }

  // Create manifest
  const manifest: Manifest = {
    version: MANIFEST_VERSION,
    sourceFile: absoluteInput,
    sourceHash: sourceHash,
    createdAt: new Date().toISOString(),
    fileType: fileType,
    splitLevel: splitLevel,
    chunks: chunks,
  };

  if (!dryRun) {
    const manifestPath = path.join(outputDir, 'manifest.json');
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf-8');
    console.log(`\nManifest written: ${manifestPath}`);
  }

  // Summary
  const totalLines = chunks.reduce((sum, c) => sum + c.lineCount, 0);
  const largeChunks = chunks.filter((c) => c.lineCount > maxLines).length;

  console.log(`\nSummary:`);
  console.log(`  Total chunks:  ${chunks.length}`);
  console.log(`  Total lines:   ${totalLines}`);
  if (largeChunks > 0) {
    console.log(`  Large chunks:  ${largeChunks} (>${maxLines} lines)`);
  }

  if (dryRun) {
    console.log(`\n[DRY RUN] No files were written.`);
  } else {
    console.log(`\nChunks written to: ${outputDir}`);
    console.log(`\nTo edit: Modify individual chunk files in the directory`);
    console.log(`To merge: chunker merge "${path.join(outputDir, 'manifest.json')}"`);
  }
}

// ============================================================================
// MERGE COMMAND
// ============================================================================

function mergeChunks(manifestPath: string, options: { output?: string; dryRun?: boolean }) {
  const dryRun = options.dryRun ?? false;

  const absoluteManifest = path.resolve(manifestPath);
  if (!fs.existsSync(absoluteManifest)) {
    console.error(`Error: Manifest not found: ${absoluteManifest}`);
    process.exit(1);
  }

  const manifest: Manifest = JSON.parse(fs.readFileSync(absoluteManifest, 'utf-8'));
  const chunksDir = path.dirname(absoluteManifest);
  const fileType = manifest.fileType || 'markdown'; // Backwards compatibility
  const verbatim = isVerbatimManifest(manifest.version);

  console.log(`\nchunker - Merging Chunks`);
  console.log(`${'='.repeat(50)}`);
  console.log(`Manifest:    ${absoluteManifest}`);
  console.log(`Source:      ${manifest.sourceFile}`);
  console.log(`File Type:   ${fileType}`);
  console.log(`Created:     ${manifest.createdAt}`);
  console.log(`Chunks:      ${manifest.chunks.length}`);
  console.log();

  // Read and validate chunks
  const chunkContents: string[] = [];
  let modifiedCount = 0;

  for (const [position, chunk] of manifest.chunks.entries()) {
    const chunkPath = path.join(chunksDir, chunk.filename);

    if (!fs.existsSync(chunkPath)) {
      console.error(`Error: Missing chunk file: ${chunkPath}`);
      process.exit(1);
    }

    const content = fs.readFileSync(chunkPath, 'utf-8');
    const currentHash = simpleHash(content);
    const modified = currentHash !== chunk.hash;

    if (modified) modifiedCount++;

    const status = modified ? '[MODIFIED]' : '[unchanged]';
    console.log(`  ${String(chunk.index).padStart(2)}. ${chunk.filename.padEnd(45)} ${status}`);
    // Markdown and TypeScript chunks end at a line break (JSON ones may not, when minified).
    if (
      modified &&
      verbatim &&
      fileType !== 'json' &&
      position < manifest.chunks.length - 1 &&
      !/[\r\n]$/.test(content)
    ) {
      console.log(
        `      WARNING: no line break at the end; its last line runs into the next chunk.`
      );
    }

    chunkContents.push(content);
  }

  console.log(`\nModified chunks: ${modifiedCount} of ${manifest.chunks.length}`);

  // Chunks of a 1.2.0+ manifest are verbatim slices: concatenation restores the source exactly
  // (byte for byte when no chunk was edited). Older manifests are merged as they were then.
  let mergedContent: string;
  if (verbatim) {
    mergedContent = chunkContents.join('');
  } else if (fileType === 'json') {
    mergedContent = mergeJsonChunks(chunkContents);
  } else {
    mergedContent = chunkContents.join('\n');
  }

  // Determine output path
  const outputPath = options.output ? path.resolve(options.output) : manifest.sourceFile;

  // Check if source file changed since split
  if (fs.existsSync(manifest.sourceFile)) {
    const currentSourceHash = simpleHash(fs.readFileSync(manifest.sourceFile, 'utf-8'));
    if (currentSourceHash !== manifest.sourceHash) {
      console.log(`\nWARNING: Source file has changed since split!`);
      console.log(`  Original hash: ${manifest.sourceHash}`);
      console.log(`  Current hash:  ${currentSourceHash}`);
      if (!options.output) {
        console.log(`\nUse --output to write to a different file, or confirm overwrite.`);
      }
    }
  }

  if (!dryRun) {
    // Create backup of original
    if (fs.existsSync(outputPath)) {
      const backupPath = `${outputPath}.backup-${Date.now()}`;
      fs.copyFileSync(outputPath, backupPath);
      console.log(`\nBackup created: ${backupPath}`);
    }

    fs.writeFileSync(outputPath, mergedContent, 'utf-8');
    console.log(`\nMerged file written: ${outputPath}`);
    console.log(`Total lines: ${countLines(mergedContent)}`);
  } else {
    console.log(`\n[DRY RUN] Would write ${countLines(mergedContent)} lines to: ${outputPath}`);
  }
}

// ============================================================================
// STATUS COMMAND
// ============================================================================

function showStatus(manifestPath: string) {
  const absoluteManifest = path.resolve(manifestPath);
  if (!fs.existsSync(absoluteManifest)) {
    console.error(`Error: Manifest not found: ${absoluteManifest}`);
    process.exit(1);
  }

  const manifest: Manifest = JSON.parse(fs.readFileSync(absoluteManifest, 'utf-8'));
  const chunksDir = path.dirname(absoluteManifest);
  const fileType = manifest.fileType || 'markdown';

  console.log(`\nchunker - Chunk Status`);
  console.log(`${'='.repeat(50)}`);
  console.log(`Source:    ${manifest.sourceFile}`);
  console.log(`File Type: ${fileType}`);
  console.log(`Created:   ${manifest.createdAt}`);
  if (fileType === 'markdown') {
    console.log(`Level:     h${manifest.splitLevel}`);
  }
  console.log();

  let modifiedCount = 0;
  let missingCount = 0;
  let totalLines = 0;

  console.log(`Chunks:\n`);
  console.log(`  #   Filename                                      Lines   Status`);
  console.log(`  ${'─'.repeat(70)}`);

  for (const chunk of manifest.chunks) {
    const chunkPath = path.join(chunksDir, chunk.filename);
    let status: string;
    let lines = chunk.lineCount;

    if (!fs.existsSync(chunkPath)) {
      status = 'MISSING';
      missingCount++;
    } else {
      const content = fs.readFileSync(chunkPath, 'utf-8');
      const currentHash = simpleHash(content);
      lines = countLines(content);

      if (currentHash !== chunk.hash) {
        status = 'MODIFIED';
        modifiedCount++;
      } else {
        status = 'unchanged';
      }
    }

    totalLines += lines;
    const statusColor =
      status === 'MODIFIED' ? '\x1b[33m' : status === 'MISSING' ? '\x1b[31m' : '\x1b[90m';
    const reset = '\x1b[0m';

    console.log(
      `  ${String(chunk.index).padStart(2)}  ${chunk.filename.padEnd(45)} ${String(lines).padStart(5)}   ${statusColor}${status}${reset}`
    );
  }

  console.log();
  console.log(`Summary:`);
  console.log(`  Total chunks:    ${manifest.chunks.length}`);
  console.log(`  Modified:        ${modifiedCount}`);
  console.log(`  Missing:         ${missingCount}`);
  console.log(`  Total lines:     ${totalLines}`);

  // Check source file
  if (fs.existsSync(manifest.sourceFile)) {
    const currentSourceHash = simpleHash(fs.readFileSync(manifest.sourceFile, 'utf-8'));
    if (currentSourceHash !== manifest.sourceHash) {
      console.log(`\n\x1b[33mWARNING: Source file modified since split!\x1b[0m`);
    }
  }
}

// ============================================================================
// HELP
// ============================================================================

function showHelp() {
  console.log(`
chunker - Split and merge large files for editing

USAGE:
  chunker split <file> [options]       Split file into chunks
  chunker merge <manifest.json>        Merge chunks back together
  chunker status <manifest.json>       Show chunk status

SPLIT OPTIONS:
  -o, --output <dir>     Output directory for chunks (default: <file>_chunks/)
  -l, --level <n>        Split level (markdown: heading level, default: 2)
  -m, --max-lines <n>    Max lines per chunk for warnings (default: 500)
  -t, --type <type>      File type: auto, markdown, json, typescript (default: auto)
  --dry-run              Show what would be done without writing files

MERGE OPTIONS:
  -o, --output <file>    Output file (default: original source file; the file it
                         replaces is first copied to <file>.backup-<timestamp>)
  --dry-run              Show what would be done without writing files

ROUND TRIP:
  Every chunk is a verbatim slice of the source: each character, line ending (LF,
  CRLF or CR) and the final newline (or its absence) is in exactly one chunk. merge
  concatenates the chunks in manifest order and adds nothing, so unedited chunks
  restore the source byte for byte, and an edit changes only its own chunk's bytes.
  Keep the line break at the end of an edited chunk (merge warns when it is gone).
  Manifests of version 1.1.0 and older are still merged as before (chunks joined
  with a newline; JSON chunks merged as objects).

EXAMPLES:
  # Split markdown by ## headings
  chunker split ARCHITECTURE.md

  # Split TypeScript by declarations
  chunker split src/index.ts

  # Split JSON by top-level keys
  chunker split package.json

  # Split with explicit type
  chunker split config.txt -t json

  # Check status and merge
  chunker status ./src_chunks/manifest.json
  chunker merge ./src_chunks/manifest.json

SUPPORTED FILE TYPES:
  - Markdown (.md)     - Splits by heading levels (##, ###, etc.)
  - JSON (.json)       - Splits by top-level object keys (chunks are fragments of the
                         source text, not standalone JSON documents)
  - TypeScript (.ts)   - Splits by top-level declarations (imports, functions, classes,
                         types) and class methods; comments and blank lines stay in
                         the chunk before them, leading text in a _preamble chunk
  - JavaScript (.js)   - Same as TypeScript

WORKFLOW:
  1. Split:   chunker split large-file.ts
  2. Edit:    Modify individual chunk files
  3. Status:  chunker status large-file_chunks/manifest.json
  4. Merge:   chunker merge large-file_chunks/manifest.json
`);
}

// ============================================================================
// CLI
// ============================================================================

interface ParsedOptions {
  output?: string;
  level?: number;
  maxLines?: number;
  type?: string;
  dryRun?: boolean;
  help?: boolean;
}

function parseArgs(args: string[]): {
  command: string;
  target: string;
  options: ParsedOptions;
} {
  const command = args[0] || 'help';
  const target = args[1] || '';
  const options: ParsedOptions = {};

  for (let i = 2; i < args.length; i++) {
    const arg = args[i];

    if (arg === '-o' || arg === '--output') {
      options.output = args[++i];
    } else if (arg === '-l' || arg === '--level') {
      options.level = parseInt(args[++i], 10);
    } else if (arg === '-m' || arg === '--max-lines') {
      options.maxLines = parseInt(args[++i], 10);
    } else if (arg === '-t' || arg === '--type') {
      options.type = args[++i];
    } else if (arg === '--dry-run') {
      options.dryRun = true;
    } else if (arg === '-h' || arg === '--help') {
      options.help = true;
    }
  }

  return { command, target, options };
}

function main() {
  const args = process.argv.slice(2);

  if (args.length === 0 || args[0] === '-h' || args[0] === '--help' || args[0] === 'help') {
    showHelp();
    return;
  }

  const { command, target, options } = parseArgs(args);

  switch (command) {
    case 'split':
      if (!target) {
        console.error('Error: Please specify a file to split');
        console.error('Usage: chunker split <file> [options]');
        process.exit(1);
      }
      splitFile(target, options);
      break;

    case 'merge':
      if (!target) {
        console.error('Error: Please specify a manifest.json file');
        console.error('Usage: chunker merge <manifest.json> [options]');
        process.exit(1);
      }
      mergeChunks(target, options);
      break;

    case 'status':
      if (!target) {
        console.error('Error: Please specify a manifest.json file');
        console.error('Usage: chunker status <manifest.json>');
        process.exit(1);
      }
      showStatus(target);
      break;

    default:
      console.error(`Unknown command: ${command}`);
      showHelp();
      process.exit(1);
  }
}

main();
