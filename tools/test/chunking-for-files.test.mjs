/**
 * Split + merge round-trip tests for tools/chunking-for-files (#2757): merging unedited
 * chunks must restore the source byte for byte (line endings and the final newline
 * included), and an edited chunk must change only its own bytes. The tool runs from source
 * under bun, as tools/README.md documents.
 *
 *   node --test tools/test/chunking-for-files.test.mjs
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const TOOL = fileURLToPath(new URL('../chunking-for-files/chunking-for-files.ts', import.meta.url));
const repoFile = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url));

const work = mkdtempSync(join(tmpdir(), 'chunk-roundtrip-'));
after(() => rmSync(work, { recursive: true, force: true }));

let counter = 0;

function runTool(args) {
  const result = spawnSync('bun', [TOOL, ...args], { encoding: 'utf8' });
  if (result.error) throw result.error;
  assert.equal(result.status, 0, `${args.join(' ')}\n${result.stdout}\n${result.stderr}`);
  return result;
}

/** Split `content` (saved as `name`); returns the manifest, its path and the chunk texts. */
function split(name, content) {
  const dir = join(work, String(counter++));
  const source = join(work, `${counter}-${name}`);
  writeFileSync(source, content);
  runTool(['split', source, '-o', dir]);
  const manifestPath = join(dir, 'manifest.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const chunks = manifest.chunks.map((c) => readFileSync(join(dir, c.filename), 'utf8'));
  return { dir, manifest, manifestPath, chunks };
}

function merge(manifestPath) {
  const output = join(work, `merged-${counter++}`);
  runTool(['merge', manifestPath, '-o', output]);
  return readFileSync(output);
}

function assertRoundTrip(name, content, { minChunks = 2 } = {}) {
  const { manifest, manifestPath, chunks } = split(name, content);
  assert.equal(manifest.version, '1.2.0');
  assert.ok(chunks.length >= minChunks, `${name}: ${chunks.length} chunk(s)`);
  assert.equal(chunks.join(''), content, `${name}: the chunks are not a partition`);
  const merged = merge(manifestPath);
  assert.ok(merged.equals(Buffer.from(content, 'utf8')), `${name}: merge is not byte-identical`);
  return { manifest, chunks };
}

const TS_FIXTURE = `/**
 * File header doc comment. It must survive split + merge.
 */

import { readFileSync } from 'node:fs';
import {
  join,
  dirname,
} from 'node:path';

export { helper } from './helper.js';
export type { Options as ReaderOptions } from './types.js';

// A plain comment between sections.
const LOCAL = 1;

export interface Options {
  /** the path */
  path: string;
  depth: number;
}

export type Mode = 'a' | 'b';

/** Reads files. */
@sealed
export class Reader {
  private readonly options: Options;

  constructor(options: Options) {
    this.options = options;
  }

  /** Read the file. */
  read(): string {
    const brace = '{ not a brace';
    const tpl = \`\${this.options.depth} } \${'{'}\`;
    return readFileSync(join(this.options.path), 'utf8') + brace + tpl;
  }

  static create(path: string): Reader {
    return new Reader({ path, depth: /\\{+/.test(path) ? 1 : 0 });
  }
}

export function parse(text: string): Options {
  if (text === '') {
    return { path: dirname('.'), depth: LOCAL };
  }
  return { path: text, depth: 0 };
}

export const run = async (x: number): Promise<number> => x * 2;

main();
export default Reader;
`;

const MARKDOWN_FIXTURE = `---
title: Fixture
# a YAML comment, not a heading
---

Intro paragraph before the first heading.

# Title

## First

Text with a code fence:

\`\`\`bash
# a shell comment, not a heading
## also not a heading
\`\`\`

## Second
### Third level stays in Second
Last line`;

describe('chunking-for-files: split + merge is byte-identical', () => {
  test('TypeScript with header comment, imports, exports, interface, class, functions', () => {
    const { manifest, chunks } = assertRoundTrip('fixture.ts', TS_FIXTURE);
    const titles = manifest.chunks.map((c) => c.title);
    assert.equal(titles[0], '_preamble');
    assert.match(chunks[0], /File header doc comment/);
    for (const expected of [
      '_imports',
      '_exports',
      'const:LOCAL',
      'interface:Options',
      'type:Mode',
      'class:Reader',
      'class:Reader.constructor',
      'class:Reader.read',
      'class:Reader.create',
      'function:parse',
      'function:run',
    ]) {
      assert.ok(titles.includes(expected), `missing section ${expected}: ${titles.join(', ')}`);
    }
    // A doc comment and decorator directly above a declaration start its section.
    const reader = chunks[titles.indexOf('class:Reader')];
    assert.ok(reader.startsWith('/** Reads files. */\n@sealed\nexport class Reader'));
    // Line ranges are contiguous and do not overlap.
    for (let i = 1; i < manifest.chunks.length; i++) {
      assert.equal(manifest.chunks[i].startLine, manifest.chunks[i - 1].endLine + 1);
    }
  });

  test('TypeScript without a trailing newline', () => {
    assertRoundTrip('no-newline.ts', TS_FIXTURE.trimEnd());
  });

  test('TypeScript with CRLF line endings', () => {
    const { chunks } = assertRoundTrip('crlf.ts', TS_FIXTURE.replace(/\n/g, '\r\n'));
    assert.ok(
      chunks.every((c) => !/[^\r]\n/.test(c)),
      'a chunk lost its CR'
    );
  });

  test('markdown with front matter, a fence of # lines and no trailing newline', () => {
    const { manifest } = assertRoundTrip('fixture.md', MARKDOWN_FIXTURE);
    assert.deepEqual(
      manifest.chunks.map((c) => c.title),
      ['_preamble', 'Title', 'First', 'Second']
    );
  });

  test('markdown with CRLF line endings and a trailing newline', () => {
    assertRoundTrip('crlf.md', MARKDOWN_FIXTURE.replace(/\n/g, '\r\n') + '\r\n');
  });

  test('JSON: the 7 KB package.json, minified JSON, nested values, CRLF', () => {
    const sample = readFileSync(
      fileURLToPath(new URL('./compress-for-context.package-sample.json', import.meta.url)),
      'utf8'
    );
    const { manifest } = assertRoundTrip('package.json', sample);
    assert.deepEqual(
      manifest.chunks.map((c) => c.title),
      Object.keys(JSON.parse(sample))
    );
    assertRoundTrip('min.json', '{"a":{"b":[1,{"c":"}"}]},"d":"x\\"y","e":null}');
    assertRoundTrip('crlf.json', '{\r\n  "a": 1,\r\n  "b": [\r\n    2\r\n  ]\r\n}\r\n');
    assertRoundTrip('array.json', '[1, 2, 3]\n', { minChunks: 1 });
    assertRoundTrip('invalid.json', '{ "a": 1, }\n', { minChunks: 1 });
  });

  test('repository files', () => {
    for (const path of [
      'tools/chunking-for-files/chunking-for-files.ts',
      'tools/compress-for-context/compress-for-context.ts',
      'CLAUDE.md',
      'package.json',
    ]) {
      const content = readFileSync(repoFile(path), 'utf8');
      assertRoundTrip(path.replace(/\//g, '_'), content);
    }
  });

  test('an empty file', () => {
    assertRoundTrip('empty.ts', '', { minChunks: 1 });
  });
});

describe('chunking-for-files: editing', () => {
  test('an edited chunk changes only its own bytes in the merged file', () => {
    const { dir, manifest, manifestPath, chunks } = split('edit.ts', TS_FIXTURE);
    const index = manifest.chunks.findIndex((c) => c.title === 'function:parse');
    assert.ok(index > 0);
    const edited = chunks[index].replace('depth: 0 }', 'depth: 42 }');
    assert.notEqual(edited, chunks[index]);
    writeFileSync(join(dir, manifest.chunks[index].filename), edited);

    const merged = merge(manifestPath).toString('utf8');
    const before = chunks.slice(0, index).join('');
    const afterChunk = chunks.slice(index + 1).join('');
    assert.equal(merged, before + edited + afterChunk);
    assert.ok(merged.startsWith(before) && merged.endsWith(afterChunk));
    assert.equal(merged.length - TS_FIXTURE.length, edited.length - chunks[index].length);
  });
});

describe('chunking-for-files: manifests before 1.2.0 merge as before', () => {
  test('markdown chunks are joined with a newline', () => {
    const dir = join(work, 'legacy-md');
    runTool(['split', writeSource('legacy.md', '# A\n'), '-o', dir]);
    writeFileSync(join(dir, 'a.md'), '# A\ntext');
    writeFileSync(join(dir, 'b.md'), '# B\nmore');
    writeLegacyManifest(dir, 'markdown', ['a.md', 'b.md']);
    assert.equal(merge(join(dir, 'manifest.json')).toString('utf8'), '# A\ntext\n# B\nmore');
  });

  test('JSON chunks are merged as objects', () => {
    const dir = join(work, 'legacy-json');
    runTool(['split', writeSource('legacy.json', '{"a":1}'), '-o', dir]);
    writeFileSync(join(dir, 'a.json'), '{\n  "a": 1\n}');
    writeFileSync(join(dir, 'b.json'), '{\n  "b": [2]\n}');
    writeLegacyManifest(dir, 'json', ['a.json', 'b.json']);
    assert.equal(
      merge(join(dir, 'manifest.json')).toString('utf8'),
      JSON.stringify({ a: 1, b: [2] }, null, 2)
    );
  });
});

function writeSource(name, content) {
  const path = join(work, name);
  writeFileSync(path, content);
  return path;
}

function writeLegacyManifest(dir, fileType, filenames) {
  const manifest = {
    version: '1.1.0',
    sourceFile: join(work, 'does-not-exist'),
    sourceHash: '00000000',
    createdAt: new Date(0).toISOString(),
    fileType,
    splitLevel: 2,
    chunks: filenames.map((filename, i) => ({
      index: i + 1,
      filename,
      title: filename,
      level: 1,
      startLine: 1,
      endLine: 1,
      lineCount: 1,
      hash: '00000000',
      modified: false,
    })),
  };
  writeFileSync(join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2));
}
