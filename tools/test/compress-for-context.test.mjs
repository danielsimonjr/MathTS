/**
 * Round-trip tests for tools/compress-for-context (#2757): `-d` must restore what was
 * compressed. The tool runs from source under bun, as tools/README.md documents.
 *
 *   node --test tools/test/compress-for-context.test.mjs
 *
 * light and medium are lossless for every format: the restored file must equal the input
 * byte for byte. aggressive applies documented lossy normalizations to markdown, text/log,
 * typescript/javascript and xml/html (and none to json, yaml, csv, tsv); for those inputs the
 * test asserts what aggressive guarantees instead: the restored file equals the input after
 * exactly those normalizations, and equals the compressed body with its legend tokens
 * expanded by the independent decoder below.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const TOOL = fileURLToPath(
  new URL('../compress-for-context/compress-for-context.ts', import.meta.url)
);
const PACKAGE_SAMPLE = fileURLToPath(
  new URL('./compress-for-context.package-sample.json', import.meta.url)
);
const LEVELS = ['light', 'medium', 'aggressive'];

const work = mkdtempSync(join(tmpdir(), 'cton-roundtrip-'));
after(() => rmSync(work, { recursive: true, force: true }));

let counter = 0;

/** Run the tool from source; fail with its output when it exits non-zero. */
function runTool(args, { expectFailure = false } = {}) {
  const result = spawnSync('bun', [TOOL, ...args, '--no-stats'], { encoding: 'utf8' });
  if (result.error) throw result.error;
  if (expectFailure) {
    assert.notEqual(result.status, 0, 'the tool should have failed');
  } else {
    assert.equal(result.status, 0, `${args.join(' ')}\n${result.stdout}\n${result.stderr}`);
  }
  return result;
}

/** Compress `content` as `format` at `level`, then decompress; returns both files' text. */
function roundTrip(content, format, level) {
  const id = counter++;
  const source = join(work, `${id}.source`);
  const packed = join(work, `${id}.packed`);
  const restored = join(work, `${id}.restored`);
  writeFileSync(source, content);
  runTool([source, '-f', format, '-l', level, '-o', packed]);
  runTool(['-d', packed, '-f', format, '-o', restored]);
  return {
    compressed: readFileSync(packed, 'utf8'),
    restored: readFileSync(restored, 'utf8'),
    restoredBytes: readFileSync(restored),
  };
}

function assertIdentical(content, result, label) {
  assert.equal(result.restored, content, `${label}: restored text differs`);
  assert.ok(result.restoredBytes.equals(Buffer.from(content, 'utf8')), `${label}: bytes differ`);
}

/**
 * Independent decoder of the CTON/2 format, written from its specification (header line
 * with a JSON legend; `§§` is a literal `§`; `§` + fixed-width base-36 id is a token).
 */
function expandIndependently(compressed) {
  if (compressed.startsWith('{"_cton":')) {
    const doc = JSON.parse(compressed);
    const keys = doc._cton.keys;
    const rename = (value) => {
      if (Array.isArray(value)) return value.map(rename);
      if (value === null || typeof value !== 'object') return value;
      const out = Object.create(null);
      for (const [k, v] of Object.entries(value))
        out[Object.hasOwn(keys, k) ? keys[k] : k] = rename(v);
      return out;
    };
    const { indent, eol, tail } = doc._cton.layout;
    return JSON.stringify(rename(doc.data), null, indent).replace(/\n/g, eol) + tail;
  }
  const newline = compressed.indexOf('\n');
  const header = compressed.slice(0, newline);
  assert.match(header, /CTON\/2 \{/, 'header line');
  const { legend } = JSON.parse(header.slice(header.indexOf('{'), header.lastIndexOf('}') + 1));
  const width = Object.keys(legend)[0]?.length ?? 2;
  const body = compressed.slice(newline + 1);
  let out = '';
  for (let i = 0; i < body.length;) {
    if (body[i] !== '§') {
      out += body[i++];
    } else if (body[i + 1] === '§') {
      out += '§';
      i += 2;
    } else {
      const token = body.slice(i, i + width);
      assert.ok(Object.hasOwn(legend, token), `unknown token ${token}`);
      out += legend[token];
      i += width;
    }
  }
  return out;
}

/** The documented aggressive normalizations (the tool's help text), as a specification. */
function aggressiveSpec(content, format) {
  let t = content;
  if (format === 'markdown') {
    t = t.replace(/\n{3,}/g, '\n\n');
    t = t.replace(/^[-*_]{3,}$/gm, '---');
    t = t.replace(/[ \t]+$/gm, '');
    t = t.replace(/<!--[\s\S]*?-->/g, '');
  } else if (format === 'typescript') {
    t = t.replace(/(?<!:)\/\/(?!\/)[^\n]*/g, '');
    t = t.replace(/\/\*[\s\S]*?\*\//g, '');
    t = t.replace(/[ \t]+$/gm, '');
    t = t.replace(/\n{3,}/g, '\n\n');
    t = t.trim();
    t = t.replace(/\s*{\s*/g, '{');
    t = t.replace(/\s*}\s*/g, '}');
    t = t.replace(/;\s+/g, ';');
  }
  return t;
}

const JSON_FIXTURE =
  JSON.stringify(
    {
      name: 'demo',
      version: '1.0.0',
      description: 'n and v and name and version: words that equal abbreviations',
      settings: { n: 'a real key named n', nm: 1, na: 2, ne: 3, '§0': '§§ § §1' },
      dependencies: { 'left-pad': '^1.3.0', lodash: '^4.17.21' },
      items: Array.from({ length: 12 }, (_, i) => ({
        name: `item ${i}`,
        version: `${i}.0.0`,
        description: 'name version dependencies',
        dependencies: { name: 'version' },
        unicode: 'é ü 😀',
      })),
      12: 'integer-like key',
    },
    null,
    2
  ) + '\n';

const MARKDOWN_FIXTURE = `---
title: Round trip
---

# Title

The dependency graph generator writes reports. The dependency graph generator writes reports.
See docs/Architecture/DEPENDENCY_GRAPH.md for details. See docs/Architecture/DEPENDENCY_GRAPH.md.

## Section with a hard break
First line ends with two spaces
second line. A literal §0 and §§ and § must survive.

<!-- an HTML comment that aggressive removes -->

***



\`\`\`bash
# a shell comment, not a heading
bun run build
\`\`\`

## Repeats
${Array.from({ length: 8 }, (_, i) => `- The dependency graph generator writes reports ${i}.`).join('\n')}
`;

const TS_FIXTURE = `/**
 * File header doc comment.
 */

import { readFileSync } from 'node:fs';
import type { Stats } from 'node:fs';

export interface Options {
  /** the path */
  path: string;
  depth: number;
}

// A plain comment with a { brace.
export class Reader {
  private readonly options: Options;

  constructor(options: Options) {
    this.options = options;
  }

  read(): string {
    const url = 'http://example.com/a // not a comment { }';
    return readFileSync(this.options.path, 'utf8') + url + \`\${this.options.depth}\`;
  }
}

export function parseOptions(text: string): Options {
  const match = /^\\{(\\d+)\\}$/.exec(text);
  return { path: text, depth: match ? Number(match[1]) : 0 };
}

export const DEFAULT_OPTIONS: Options = { path: '.', depth: 1 };
export const describe = (s: Stats): string => \`size \${s.size} § \${'§0'}\`;
${Array.from({ length: 6 }, (_, i) => `export const value${i} = parseOptions('{${i}}'); // value ${i}`).join('\n')}
`;

describe('compress-for-context: the four inputs at every level', () => {
  const inputs = [
    { label: 'JSON', format: 'json', content: JSON_FIXTURE, lossyAtAggressive: false },
    {
      label: '7 KB package.json repro',
      format: 'json',
      content: readFileSync(PACKAGE_SAMPLE, 'utf8'),
      lossyAtAggressive: false,
    },
    { label: 'markdown', format: 'markdown', content: MARKDOWN_FIXTURE, lossyAtAggressive: true },
    { label: 'TypeScript', format: 'typescript', content: TS_FIXTURE, lossyAtAggressive: true },
  ];

  for (const input of inputs) {
    for (const level of LEVELS) {
      test(`${input.label}, ${level}`, () => {
        const result = roundTrip(input.content, input.format, level);
        // Whatever the level, -d expands exactly the compressed body: never more, never less.
        assert.equal(result.restored, expandIndependently(result.compressed), 'decoder');
        if (level === 'aggressive' && input.lossyAtAggressive) {
          // aggressive is lossy here BY DESIGN: comments, trailing whitespace, ... are gone.
          // The guarantee is the documented normalization, restored exactly.
          assert.notEqual(result.restored, input.content, 'the fixture exercises a lossy step');
          assert.equal(result.restored, aggressiveSpec(input.content, input.format));
        } else {
          assertIdentical(input.content, result, `${input.label} ${level}`);
        }
      });
    }
  }

  test('the 7 KB repro stays JSON with the legend in _cton', () => {
    const { compressed } = roundTrip(readFileSync(PACKAGE_SAMPLE, 'utf8'), 'json', 'medium');
    const doc = JSON.parse(compressed);
    assert.equal(doc._cton.v, 2);
    assert.ok(compressed.length < readFileSync(PACKAGE_SAMPLE, 'utf8').length);
  });

  test('JSON keys are abbreviated, values that equal an abbreviation are not touched', () => {
    const { compressed } = roundTrip(JSON_FIXTURE, 'json', 'aggressive');
    const doc = JSON.parse(compressed);
    assert.ok(Object.keys(doc._cton.keys).length > 0, 'some key was abbreviated');
    const realKeys = new Set();
    (function collect(v) {
      if (Array.isArray(v)) v.forEach(collect);
      else if (v && typeof v === 'object') {
        for (const [k, x] of Object.entries(v)) {
          realKeys.add(k);
          collect(x);
        }
      }
    })(JSON.parse(JSON_FIXTURE));
    for (const abbrev of Object.keys(doc._cton.keys)) {
      assert.ok(!realKeys.has(abbrev), `abbreviation "${abbrev}" equals a real key`);
    }
  });
});

describe('compress-for-context: lossless formats and edge cases', () => {
  const lossless = [
    [
      'yaml',
      'name: demo\nversion: 1\nscripts:\n  build: tsc\n  test: vitest\n' +
        'dependencies:\n  dependency_name: version\n'.repeat(6) +
        '# a comment § §0\n',
    ],
    [
      'csv',
      'identifier,description,category\n' +
        Array.from({ length: 9 }, (_, i) => `${i},"quoted, with comma",category_alpha\n`).join('') +
        '\n10,  spaced  ,x\n',
    ],
    ['tsv', 'identifier\tdescription\n' + 'abc\trepeated description value\n'.repeat(8)],
    ['text', 'A line with § and §§ and §0.\n' + 'The same sentence repeats here.\n'.repeat(10)],
    ['json', '{ "a" : 1.0, "b": "\\u00e9", "a": 2,\n\t"c": [1,2] }'],
    [
      'json',
      '{\r\n\t"x": [\r\n\t\t1\r\n\t],\r\n\t"__proto__": {"polluted": true},\r\n\t"7": "index"\r\n}',
    ],
    [
      'json',
      '[{"alpha_beta":1},{"alpha_beta":2},{"alpha_beta":3},{"alpha_beta":4},{"alpha_beta":5}]',
    ],
    ['json', '"just a string"'],
    ['json', 'not json at all § §0'],
    ['json', ''],
  ];
  for (const [format, content] of lossless) {
    for (const level of LEVELS) {
      test(`${format} ${JSON.stringify(content.slice(0, 24))}, ${level}`, () => {
        const result = roundTrip(content, format, level);
        assertIdentical(content, result, `${format} ${level}`);
        assert.equal(result.restored, expandIndependently(result.compressed), 'decoder');
      });
    }
  }

  const losslessBelowAggressive = [
    ['markdown', MARKDOWN_FIXTURE.replace(/\n/g, '\r\n')],
    ['markdown', 'no trailing newline\n\n## Heading\ntext text text text'],
    ['text', 'tabs\tand  double  spaces\r\nare kept\r\n\r\n\r\n\r\nat light and medium'],
    [
      'log',
      '2025-12-15T10:30:45.123Z INFO started\n'.repeat(6) + '2025-12-15T10:30:46Z ERROR failed\n',
    ],
    [
      'xml',
      '<root>\n  <!-- comment -->\n' +
        '  <element attribute="value">text</element>\n'.repeat(6) +
        '</root>\n',
    ],
    ['html', '<p>§0 &sect; §</p>\n'.repeat(7)],
    ['javascript', TS_FIXTURE.replace(/: [A-Za-z]+/g, '')],
  ];
  for (const [format, content] of losslessBelowAggressive) {
    for (const level of ['light', 'medium']) {
      test(`${format} ${JSON.stringify(content.slice(0, 24))}, ${level}`, () => {
        assertIdentical(content, roundTrip(content, format, level), `${format} ${level}`);
      });
    }
    test(`${format} ${JSON.stringify(content.slice(0, 24))}, aggressive decodes exactly`, () => {
      const result = roundTrip(content, format, 'aggressive');
      assert.equal(result.restored, expandIndependently(result.compressed));
    });
  }

  test('a corrupt token is an error, not a silent change', () => {
    const packed = join(work, 'corrupt.compact.md');
    writeFileSync(packed, '<!-- CTON/2 {"legend":{"§0":"abc"}} -->\nok §0 then §9\n');
    runTool(['-d', packed, '-o', join(work, 'corrupt.md')], { expectFailure: true });
  });
});

describe('compress-for-context: the unversioned format of the earlier tool is still read', () => {
  test('old JSON: keys renamed in the structure, values untouched', () => {
    // Written by the earlier tool from a 2-space JSON file. Its own -d turned this into
    // "dependencitemsesescritemsptitemsonamemo" and similar, because it replaced every
    // legend token anywhere in the text, repeatedly.
    const old =
      '{"_legend":{"v":"version","n":"name","d":"dependencies","de":"description","lp":"left-pad","i":"items"},' +
      '"n":"demo","v":"1.0.0","de":"name and version of the demo","d":{"lp":"^1.3.0"},' +
      '"i":[{"n":"a","v":"1"},{"n":"b","v":"2"}]}';
    const original = {
      name: 'demo',
      version: '1.0.0',
      description: 'name and version of the demo',
      dependencies: { 'left-pad': '^1.3.0' },
      items: [
        { name: 'a', version: '1' },
        { name: 'b', version: '2' },
      ],
    };
    const packed = join(work, 'old.compact.json');
    const restored = join(work, 'old.json');
    writeFileSync(packed, old);
    runTool(['-d', packed, '-o', restored]);
    // The earlier tool printed the restored JSON with a 2-space indent and no final newline.
    assert.equal(readFileSync(restored, 'utf8'), JSON.stringify(original, null, 2));
  });

  test('old markdown: §N tokens replaced in one pass, the longest token first', () => {
    const sections = Array.from(
      { length: 6 },
      (_, i) =>
        `## Section ${i + 1}\n\nThe dependency graph generator writes reports.\nSee docs/Architecture/DEPENDENCY_GRAPH.md for details.\n\n`
    ).join('');
    // Exact output of the earlier tool for `sections` at its default level.
    const old =
      '<!-- §: §0= docs/Architecture/DEPENDENCY_GRAPH.md for | §1=\nSee docs/Architecture/DEPENDENCY_GRAPH. | §2= dependency graph generator | §3=\n\nThe dependency graph | §4= generator writes  | §5= writes reports. | §6= for details. | §7=\n\n## Section  | §8= details.\n\n## | §9=.\nSee  -->\n' +
      '## Section 1\n\nThe§2§5\nSee§0 details.§72\n\nThe§2§5\nSee§0 details.§73\n\nThe§2§5\nSee§0 details.§74\n\nThe§2§5\nSee§0 details.§75\n\nThe§2§5\nSee§0 details.§76\n\nThe§2§5\nSee§0 details.\n\n';
    const packed = join(work, 'old.compact.md');
    const restored = join(work, 'old.md');
    writeFileSync(packed, old);
    runTool(['-d', packed, '-o', restored]);
    assert.equal(readFileSync(restored, 'utf8'), sections);
  });
});
