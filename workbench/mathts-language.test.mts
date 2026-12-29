import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import {
  CompletionItemKind,
  Position,
  createEditor,
  getDefaultLanguageRegistry,
  getModel,
} from '@danielsimonjr/fourjs-ui/editor';
import { catalog } from './catalog.mjs';
import { createMathTSLanguages, MATHTS_LANGUAGE } from './mathts-language.mjs';

function fixture(t: TestContext, value: string, dependencies: () => string[] = () => []) {
  const languages = createMathTSLanguages(dependencies);
  const view = createEditor(null, { language: MATHTS_LANGUAGE, value }, { languages });
  t.after(() => {
    view.dispose();
    languages.dispose();
  });
  return view;
}

test('MathTS colors calls, scientific notation, constants, transposes and comments', (t) => {
  const view = fixture(t, "sqrt(3.4e-5) + pi * x' + y' × √θ # foo");
  const line = view.getValue();
  const tokens = view.tokenization?.getLineTokens(1);
  assert.ok(tokens);
  const type = (text: string) => tokens.find((token) => token.offset === line.indexOf(text))?.type;
  assert.equal(type('sqrt'), 'function');
  assert.equal(type('3.4e-5'), 'number');
  assert.equal(type('pi'), 'constant');
  assert.equal(type("x'"), 'variable');
  assert.equal(type("'"), 'operator');
  assert.equal(type("y'"), 'variable');
  assert.equal(type('×'), 'operator');
  assert.equal(type('√'), 'function');
  assert.equal(type('θ'), 'variable');
  assert.equal(type('#'), 'comment');
});

test('catalog completions insert a call with the caret inside, preserving existing arguments', async (t) => {
  const view = fixture(t, '2 + sq');
  const suggest = view.suggest;
  assert.ok(suggest);
  const state = await suggest.trigger(new Position(1, 7));
  assert.equal(state.items[state.selectedIndex].label, 'sqrt');
  const accepted = await suggest.acceptSelected();
  assert.equal(view.getValue(), '2 + sqrt()');
  assert.equal(accepted.selections[0].positionColumn, 10);
  view.setValue('2 + sqrr(16)');
  await suggest.trigger(new Position(1, 7));
  await suggest.acceptSelected();
  assert.equal(view.getValue(), '2 + sqrt(16)');
  const hover = await view.hover?.showAtPosition(new Position(1, 7));
  assert.match(hover?.contents[0].value ?? '', /sqrt\(x\).*sqrt\(9\).*3/s);
});

test('each editor offers the reviewed catalog and only the active cell’s direct dependencies', async (t) => {
  let ids = ['mass', 'sum', 'sum', 'not a symbol'];
  const before = getDefaultLanguageRegistry().getCompletionItemProviders(MATHTS_LANGUAGE).length;
  const view = fixture(t, '', () => ids);
  const other = fixture(t, '');
  const position = new Position(1, 1);
  const suggest = view.suggest;
  assert.ok(suggest);
  const { items } = await suggest.trigger(position);
  const labels = items.map(({ label }) => label);
  assert.equal(new Set(labels).size, labels.length);
  for (const group of [...catalog.Functions, ...catalog.Constants]) {
    for (const entry of group.entries) assert.ok(labels.includes(entry.title.split('(')[0]));
  }
  assert.ok(labels.includes('mass'));
  assert.ok(!labels.includes('not a symbol'));
  assert.equal(items.find(({ label }) => label === 'sum')?.item.kind, CompletionItemKind.Variable);
  assert.equal(items.find(({ label }) => label === 'pi')?.item.kind, CompletionItemKind.Constant);
  assert.ok(!(await other.suggest?.trigger(position))?.items.some(({ label }) => label === 'mass'));
  ids = ['weight'];
  const updated = (await suggest.trigger(position)).items;
  assert.ok(updated.some(({ label }) => label === 'weight'));
  assert.ok(!updated.some(({ label }) => label === 'mass'));
  assert.equal(
    updated.find(({ label }) => label === 'sum')?.item.kind,
    CompletionItemKind.Function
  );
  assert.equal(
    getDefaultLanguageRegistry().getCompletionItemProviders(MATHTS_LANGUAGE).length,
    before
  );
});

test('hover and suggestions stay out of strings, scientific exponents and multiline comments', async (t) => {
  const view = fixture(t, '"pi" + 5e-7 /*\nsqrt(4)\n*/ + mass + pi', () => ['mass']);
  const { hover, suggest } = view;
  assert.ok(hover && suggest);
  for (const pos of [new Position(1, 3), new Position(1, 9), new Position(2, 3)]) {
    assert.equal((await hover.showAtPosition(pos)).visible, false);
    assert.equal((await suggest.trigger(pos)).visible, false);
  }
  assert.match(
    (await hover.showAtPosition(new Position(3, 7))).contents[0].value,
    /Cell dependency/
  );
  assert.match(
    (await hover.showAtPosition(new Position(3, 14))).contents[0].value,
    /circumference/
  );
  view.setValue('pi');
  assert.match((await hover.showAtPosition(new Position(1, 2))).contents[0].value, /circumference/);
});

test('unit suggestions honor quantity context, symbol case and conversion dimensions', async (t) => {
  const view = fixture(t, '1.0e+2 Ki');
  const { suggest, hover } = view;
  assert.ok(suggest && hover);
  const atEnd = () => suggest.trigger(new Position(1, view.getValue().length + 1));
  const info = await atEnd();
  assert.equal(info.items[info.selectedIndex].label, 'KiB');
  await suggest.acceptSelected();
  assert.equal(view.getValue(), '1.0e+2 KiB');
  assert.match((await hover.showAtPosition(new Position(1, 9))).contents[0].value, /Kibibyte/);
  view.setValue('12 m/s to ');
  const destinations = (await atEnd()).items;
  assert.ok(destinations.every(({ item }) => item.kind === CompletionItemKind.Unit));
  assert.ok(destinations.some(({ label }) => label === 'km/h'));
  assert.ok(!destinations.some(({ label }) => label === 'kW'));
  view.setValue('12 m/s to k');
  await atEnd();
  await suggest.acceptSelected();
  assert.equal(view.getValue(), '12 m/s to km/h');
  assert.match(
    (await hover.showAtPosition(new Position(1, 6))).contents[0].value,
    /Metres per second/
  );
  view.setValue('2 + ');
  assert.ok(!(await atEnd()).items.some(({ item }) => item.kind === CompletionItemKind.Unit));
});

test('switching cells disposes the source model, tokenizer and language providers', async () => {
  const languages = createMathTSLanguages(() => []);
  const view = createEditor(null, { language: MATHTS_LANGUAGE, value: 'sq' }, { languages });
  const model = view.getModel();
  const edits: string[] = [];
  try {
    assert.ok(model && view.suggest);
    assert.equal(getModel(model.uri), model);
    view.onDidChangeModelContent(() => edits.push(view.getValue()));
    await view.suggest.trigger(new Position(1, 3));
    await view.suggest.acceptSelected();
  } finally {
    view.dispose();
    languages.dispose();
  }
  assert.deepEqual(edits, ['sqrt()']);
  assert.ok(model.isDisposed());
  assert.equal(getModel(model.uri), null);
  assert.equal(languages.getTokensProvider(MATHTS_LANGUAGE), null);
  assert.deepEqual(languages.getCompletionItemProviders(MATHTS_LANGUAGE), []);
  assert.deepEqual(languages.getHoverProviders(MATHTS_LANGUAGE), []);
});

test('partial compound units keep their full replacement span through / and ^', async (t) => {
  const view = fixture(t, '', () => ['sum']);
  const { suggest, hover } = view;
  assert.ok(suggest && hover);
  for (const [source, unit, result] of [
    ['12 m/s to km/', 'km/h', '12 m/s to km/h'],
    ['10 cm/', 'cm/s^2', '10 cm/s^2'],
    ['10 m^2 to cm^', 'cm^2', '10 m^2 to cm^2'],
  ]) {
    view.setValue(source);
    const { items } = await suggest.trigger(new Position(1, source.length + 1));
    assert.deepEqual(
      items.map(({ label }) => label),
      [unit]
    );
    await suggest.acceptSelected();
    assert.equal(view.getValue(), result);
    assert.ok((await hover.showAtPosition(new Position(1, result.length))).visible);
  }
});
