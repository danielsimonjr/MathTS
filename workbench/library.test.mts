import assert from 'node:assert/strict';
import test from 'node:test';
import { createExecutor, formatResult } from '@danielsimonjr/mathts-workbook';
import { Unit } from '@danielsimonjr/mathts-core';
import {
  catalog,
  conversionValue,
  insertion,
  keypadRows,
  unitGroups,
  validPair,
} from './catalog.mjs';

async function run(sources: string[]) {
  const report = await createExecutor({
    version: '1.0',
    metadata: {},
    runtime: { engine: 'mathts', execution: 'reactive' },
    cells: sources.map((content, index) => ({ id: 'cell' + index, type: 'code', content })),
  }).runReport();
  assert.equal(report.cells.length, sources.length);
  return report.cells.map((cell, index) => {
    assert.equal(cell.status, 'success', sources[index] + ' ' + (cell.error ?? ''));
    return cell.output;
  });
}

async function evaluate(sources: string[]) {
  return (await run(sources)).map(formatResult);
}

test('the workbook evaluates every library example as advertised', async () => {
  const entries = Object.values(catalog).flatMap((sections) =>
    sections.flatMap((section) => section.entries)
  );
  const results = await evaluate(entries.map((entry) => entry.source));
  for (const [index, entry] of entries.entries()) {
    if (entry.answer) assert.equal(results[index], entry.answer, entry.source);
  }
});

test('keypad symbols produce workbook syntax in context', async () => {
  const inputs = keypadRows.flat().map(([, source]) => {
    if (source === '(') return source + '3)';
    if (source === ')') return '(3' + source;
    if (source === ', ') return '[1' + source + '2]';
    if (source.includes('(') || /^\w+$/.test(source)) return source;
    if (['%', '!', ' deg', ' rad', '^2', '^3'].includes(source)) return '3' + source;
    return '3' + source + '2';
  });
  await evaluate(inputs);
});

test('insertion selects just the first argument and writes explicit degrees', async () => {
  assert.deepEqual(insertion('(', false), ['(']);
  assert.deepEqual(insertion('sqrt(9)', false), ['sqrt(9)', 5, 6]);
  assert.deepEqual(insertion('sin(pi / 2)', false), ['sin(pi / 2)', 4, 10]);
  assert.deepEqual(insertion('combinations(5, 2)', false), ['combinations(5, 2)', 13, 14]);
  assert.deepEqual(insertion('dot([1, 2], [3, 4])', false), ['dot([1, 2], [3, 4])', 4, 10]);
  assert.deepEqual(insertion('1 m/s^2', true), ['1 m/s^2', 0, 1]);
  const trig = ['sin', 'cos', 'tan'].map((name) => {
    const source = name + '(30 deg)';
    assert.deepEqual(insertion(name + '(0)', true), [source, 4, 6]);
    return source;
  });
  assert.equal((await evaluate(trig))[0], '0.5');
});

test('every inserted conversion agrees with the conversion strip', async () => {
  const cases = [];
  for (const { units } of unitGroups) {
    for (const from of Object.keys(units)) {
      const value = new Unit(1, from);
      for (const to of Object.keys(units)) {
        assert.ok(validPair(from, to));
        cases.push({ source: '1 ' + from + ' to ' + to, to, expected: value.toNumeric(to) });
      }
    }
  }
  const outputs = await run(cases.map(({ source }) => source));
  for (const [index, { source, to, expected }] of cases.entries()) {
    const result = (outputs[index] as Unit).toNumeric(to);
    assert.ok(typeof result === 'number' && typeof expected === 'number', source);
    assert.ok(Math.abs(result - expected) <= 1e-12 * Math.max(1, Math.abs(expected)), source);
  }
  assert.deepEqual(
    await evaluate(['1 KiB to B', '1 kB to B', '-40 degF to degC', '1 Gal to m/s^2']),
    ['1024 B', '1000 B', '-40 degC', '0.01 m / s^2']
  );
});

test('the bridge rejects unlisted, cross-dimension and inherited unit names', () => {
  for (const invalid of ['KB', 'kg', 'b', 'constructor', '__proto__', 'toString', '', '3 KiB']) {
    assert.equal(validPair(invalid, 'B'), false);
    assert.equal(validPair('B', invalid), false);
  }
});

test('conversion input requires a finite signed decimal, including scientific notation', () => {
  assert.equal(conversionValue(' +.5e2 '), 50);
  assert.equal(conversionValue('-0.2'), -0.2);
  assert.equal(conversionValue('0e8'), 0);
  for (const invalid of [
    '',
    ' ',
    '1e-900',
    '1e309',
    '0xFF',
    '1,000',
    '1 m',
    'Infinity',
    '--2',
    '3+4',
  ]) {
    assert.equal(conversionValue(invalid), undefined, invalid);
  }
});
