import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { createEditor } from '@danielsimonjr/fourjs-ui/editor';
import { installEditorTouch } from './editor-touch.mjs';

function dispatch(target: EventTarget, type: string, data = {}) {
  const event = Object.assign(new Event(type, { cancelable: true }), data);
  target.dispatchEvent(event);
  return event.defaultPrevented;
}

function fixture(t: TestContext, value = '1234') {
  const editor = createEditor(null, { value, scrollBeyondLastLine: false });
  editor.layout({ width: 200, height: 100 });
  editor.setPosition({ lineNumber: 1, column: 3 });
  const host = Object.assign(new EventTarget(), {
    widget: false,
    closest() {
      return this.widget ? this : null;
    },
  });
  let blurred = 0;
  const input = Object.assign(new EventTarget(), {
    blur() {
      blurred++;
      dispatch(input, 'blur');
    },
  });
  // As in the mounted editor, FourJS's normal keyboard bridge runs first.
  input.addEventListener('keydown', (event) => {
    const { key } = event as KeyboardEvent;
    const modifiers = { ctrl: false, shift: false, alt: false, meta: false };
    if (editor.handleKeyDown({ key, code: key, modifiers })) event.preventDefault();
  });
  const dispose = installEditorTouch(editor, host, input);
  t.after(() => {
    dispose();
    editor.dispose();
  });
  const before = (inputType: string, isComposing = false) =>
    dispatch(input, 'beforeinput', { inputType, isComposing });
  const touch = (type: string, ...ys: number[]) =>
    dispatch(host, type, {
      touches: ys.map((clientY, identifier) => ({ clientX: 20, clientY, identifier })),
    });
  return { editor, host, input, before, touch, blurred: () => blurred, dispose };
}

test('virtual Backspace and Delete use the FourJS cursor and leave insertion to the editor', (t) => {
  const { editor, before, input, dispose } = fixture(t);
  dispatch(input, 'keydown', { key: 'Unidentified' });
  assert.ok(before('deleteContentBackward'));
  assert.equal(editor.getValue(), '134');
  assert.ok(before('deleteContentForward'));
  assert.equal(editor.getValue(), '14');
  assert.equal(before('insertText'), false);
  dispose();
  assert.equal(before('deleteContentForward'), false);
  assert.equal(editor.getValue(), '14');
});

test('a physical key followed by beforeinput deletes only once', (t) => {
  const { editor, before, input } = fixture(t);
  for (const [key, type, value] of [
    ['Backspace', 'deleteContentBackward', '134'],
    ['Delete', 'deleteContentForward', '14'],
  ]) {
    assert.ok(dispatch(input, 'keydown', { key }));
    assert.ok(before(type));
    assert.equal(editor.getValue(), value);
    dispatch(input, 'keyup', { key });
  }
  assert.ok(before('deleteContentForward'));
  assert.equal(editor.getValue(), '1');
});

test('a one-finger pan scrolls long cells, dismisses the keyboard and preserves taps', (t) => {
  const { editor, touch, blurred, host, dispose } = fixture(t, 'long cell\n'.repeat(60));
  touch('touchstart', 80);
  assert.equal(touch('touchmove', 79), false);
  assert.equal(blurred(), 0);
  assert.ok(touch('touchmove', 40));
  assert.ok(touch('touchmove', 20));
  assert.equal(editor.getScrollTop(), 60);
  assert.equal(blurred(), 1);
  touch('touchend');
  assert.equal(touch('touchmove', 90), false);
  host.widget = true;
  touch('touchstart', 80);
  assert.equal(touch('touchmove', 20), false);
  host.widget = false;
  touch('touchstart', 80);
  assert.equal(touch('touchmove', 20, 40), false);
  assert.equal(touch('touchmove', 10), false);
  touch('touchstart', 80);
  touch('touchcancel');
  assert.equal(touch('touchmove', 20), false);
  dispose();
  touch('touchstart', 80);
  assert.equal(touch('touchmove', 20), false);
  assert.equal(editor.getScrollTop(), 60);
});

test('an active IME keeps focus and owns composition edits', (t) => {
  const value = 'test\n'.repeat(60);
  const { editor, before, touch, input, blurred } = fixture(t, value);
  dispatch(input, 'compositionstart');
  assert.equal(before('deleteContentBackward'), false);
  touch('touchstart', 80);
  assert.ok(touch('touchmove', 20));
  assert.equal(blurred(), 0);
  dispatch(input, 'compositionend');
  assert.equal(before('deleteContentForward', true), false);
  assert.equal(editor.getValue(), value);
  assert.ok(before('deleteContentBackward'));
  assert.equal(editor.getValue(), value.replace('test', 'tst'));
});
