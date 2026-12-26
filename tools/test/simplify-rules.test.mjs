/** #3034. Check the audit against the ordered source list and the built runtime. */
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import { defaultRulesFor } from '../../functions/src/algebra/symbolic/simplify/rules.ts';
import { evaluate, isAlways, simplify, symbolicEqual } from '@danielsimonjr/mathts-functions';
import * as compat from '@danielsimonjr/mathts-compat';

// Follow the compat workspace pin even when dependencies are installed in isolation.
const math = createRequire(new URL('../../compat/package.json', import.meta.url))('mathjs');
const noncommutative = { multiply: { commutative: false } };
const contexts = [
  simplify.defaultContext,
  simplify.realContext,
  simplify.positiveContext,
  noncommutative,
];

function flags(properties) {
  return Object.entries(properties ?? {}).flatMap(([op, values]) =>
    Object.entries(values).map(([key, value]) => [op, key, value])
  );
}

function display(properties) {
  return (
    flags(properties)
      .map(([op, key, value]) => `${op}.${key}=${value}`)
      .join(', ') || '—'
  );
}

// The four incoming contexts use the simplifyUtil defaults for omitted properties.
// The lookup deliberately uses the actual key, even when it is "addition".
function eligible(assuming, context) {
  const defaults = simplify.defaultContext;
  return flags(assuming).every(
    ([op, key, value]) =>
      (context[op]?.[key] ?? defaults[op]?.[key] ?? defaults.defaultF[key]) === value
  );
}

function describeRule(rule, index) {
  const pattern = typeof rule === 'function' ? rule.name : (rule.s ?? `${rule.l} -> ${rule.r}`);
  const enabled = contexts
    .map((context, i) => (eligible(rule.assuming, context) ? 'DRPN'[i] : '-'))
    .join('');
  return [
    String(index + 1),
    '`' + pattern.trim().replace(/\s+/g, ' ') + '`',
    display(rule.assuming),
    display(rule.imposeContext),
    rule.repeat ? 'yes' : 'no',
    enabled,
  ];
}

test('the audit records each ordered rule, guard, matching override and callback', () => {
  const rows = readFileSync(new URL('../../docs/audit/simplify-rules.md', import.meta.url), 'utf8')
    .split('\n')
    .filter((line) => /^\|\s*\d+\s*\|/.test(line))
    .map((line) =>
      line
        .split('|')
        .slice(1, -1)
        .map((field) => field.trim())
    );
  const source = defaultRulesFor(
    function simplifyCore() {},
    function simplifyConstant() {}
  );
  assert.deepEqual(simplify.rules.map(describeRule), source.map(describeRule));
  assert.deepEqual(
    rows.map((row) => row.slice(0, 6)),
    source.map(describeRule)
  );
  for (const row of rows)
    assert.ok(row.length === 7 && row[6], 'missing proof target for ' + row[0]);
  const lemmas = readFileSync(
    new URL('../../lean/lake/MathTS/Cert/Simplify.lean', import.meta.url),
    'utf8'
  );
  assert.deepEqual(
    [...lemmas.matchAll(/^-- (.+)\ntheorem rule(\d+) /gm)].map(([, pattern, number]) => [
      number,
      '`' + pattern + '`',
    ]),
    rows
      .filter(([number]) => !['1', '2', '23', '39'].includes(number))
      .map((row) => row.slice(0, 2))
  );
  assert.equal(simplify.rules[22], simplify.rules[38]);
});

test('the pinned reference, compat and native agree on the audited probes', () => {
  assert.equal(math.version, '15.3.0');
  const cases = [
    ['x/x', ['1', 'x/x', '1', '1']],
    ['(x^2)^(1/2)', ['x', '(x^2)^(1/2)', 'x', 'x']],
    ['(x*y)^(1/2)', ['x^(1/2)*y^(1/2)', 'x^(1/2)*y^(1/2)', 'x^(1/2)*y^(1/2)', '(x*y)^(1/2)']],
    ['x/(y/z)', ['x*z/y', 'x*z/y', 'x*z/y', 'x*z*y^(-1)']],
    ['0*(1/x)', ['0', '0', '0', '0']],
    ['(1/x)-(1/x)', ['0', '0', '0', '0']],
    ['abs(x)', ['abs(x)', 'abs(x)', 'x', 'abs(x)']],
    ['(x*y)^(-1)', ['1/x/y', '1/x/y', '1/x/y', 'y^(-1)*x^(-1)']],
  ];
  for (const api of [math, compat, { simplify, symbolicEqual }]) {
    const s = api.simplify;
    for (const [input, expected] of cases) {
      const actual = [undefined, s.realContext, s.positiveContext, noncommutative].map((context) =>
        String(context ? s(input, {}, { context }) : s(input)).replace(/\s/g, '')
      );
      assert.deepEqual(actual, expected, input);
    }
    for (const [a, b, normal, real] of [
      ['x/x', '1', true, false],
      ['(x^2-1)/(x-1)', 'x+1', false, false],
      ['(x^2)^(1/2)', 'x', true, false],
      ['(x*y)^(1/2)', 'x^(1/2)*y^(1/2)', true, true],
    ]) {
      assert.equal(api.symbolicEqual(a, b), normal, a);
      assert.equal(api.symbolicEqual(a, b, { context: s.realContext }), real, a);
      if (api.simplify === simplify) assert.equal(isAlways(a + ' == ' + b), true, a);
    }
  }
});

test('isolated rules distinguish context selection from whole-pipeline behavior', () => {
  const one = (index, input, context = simplify.realContext) =>
    String(simplify(input, [simplify.rules[index - 1]], {}, { context })).replace(/\s/g, '');
  assert.equal(one(1, '0*(1/x)'), '0');
  assert.equal(one(13, '(x*y)^(1/2)'), 'x^(1/2)*y^(1/2)');
  assert.equal(one(15, '(x^2)^(1/2)'), '(x^2)^(1/2)');
  assert.equal(one(25, '(1/x)+-(1/x)'), '0');
  assert.equal(one(53, 'x/(y/z)'), 'x*z/y');
  assert.equal(one(14, '(x*y)^-1', noncommutative), 'y^(-1)*x^(-1)');
  assert.equal(one(51, 'x-(y+z)', simplify.defaultContext), 'x-(y+z)');
  assert.equal(one(51, 'x-(y+z)', { addition: { associative: true, commutative: true } }), 'x-y-z');
});

test('concrete evaluations expose branch changes and removed singularities', () => {
  const point = { x: -1, y: -1 };
  const input = '(x*y)^(1/2)';
  assert.equal(evaluate(input, point), 1);
  const split = simplify(input, {}, { context: simplify.realContext }).evaluate(point);
  assert.ok(Math.abs(split.re + 1) < 1e-12 && Math.abs(split.im) < 1e-12);
  assert.equal(evaluate('(x^2)^(1/2)', { x: -3 }), 3);
  assert.equal(simplify('(x^2)^(1/2)').evaluate({ x: -3 }), -3);
  for (const [expr, x] of [
    ['x/x', 0],
    ['(x^2-1)/(x-1)', 1],
    ['0*(1/x)', 0],
    ['(1/x)-(1/x)', 0],
  ]) {
    assert.ok(Number.isNaN(evaluate(expr, { x })), expr);
  }
});

test('both constant callbacks expose the binary64 limit of exact folding', () => {
  const expression = '9007199254740992 + 1';
  for (const position of [23, 39]) {
    const folded = simplify(expression, [simplify.rules[position - 1]]).evaluate();
    assert.equal(folded, 2 ** 53);
    assert.equal(9007199254740992n + 1n - BigInt(folded), 1n);
  }
});
