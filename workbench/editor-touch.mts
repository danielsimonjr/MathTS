import type { CodeEditor } from '@danielsimonjr/fourjs-ui/editor';

/** Route touch gestures and virtual keyboard deletes through the FourJS model. */
export function installEditorTouch(
  editor: CodeEditor,
  host: Pick<HTMLElement, 'addEventListener'>,
  input: Pick<HTMLTextAreaElement, 'addEventListener' | 'blur'>
) {
  const controller = new AbortController();
  const { signal } = controller;
  let composing = false;
  let handledKey = '';
  const resetKey = () => {
    handledKey = '';
  };

  input.addEventListener(
    'compositionstart',
    () => {
      resetKey();
      composing = true;
    },
    { signal }
  );
  input.addEventListener(
    'compositionend',
    () => {
      composing = false;
    },
    { signal }
  );
  // FourJS registered its keydown listener first. A keyboard can also send
  // beforeinput for that same key, even though the editor consumed it.
  input.addEventListener(
    'keydown',
    (event) => {
      handledKey = event.defaultPrevented ? event.key : '';
    },
    { signal }
  );
  input.addEventListener('keyup', resetKey, { signal });
  input.addEventListener('blur', resetKey, { signal });
  input.addEventListener(
    'beforeinput',
    (event) => {
      if (composing || event.isComposing || event.defaultPrevented || !event.cancelable) return;
      const key =
        event.inputType === 'deleteContentBackward'
          ? 'Backspace'
          : event.inputType === 'deleteContentForward'
            ? 'Delete'
            : '';
      if (!key) return;
      const modifiers = { ctrl: false, shift: false, alt: false, meta: false };
      if (handledKey === key || editor.handleKeyDown({ key, code: key, modifiers })) {
        event.preventDefault();
      }
    },
    { signal }
  );

  let previous: Touch | undefined;
  let panning = false;
  const stop = () => {
    previous = undefined;
    panning = false;
  };
  host.addEventListener(
    'touchstart',
    (event) => {
      stop();
      if (
        event.touches.length !== 1 ||
        (event.target as Element).closest('[data-four-editor-widget]')
      )
        return;
      previous = event.touches[0];
    },
    { signal, passive: true }
  );
  host.addEventListener(
    'touchmove',
    (event) => {
      if (!previous) return;
      const next = event.touches[0];
      if (event.touches.length !== 1 || next.identifier !== previous.identifier) return stop();
      if (!event.cancelable || event.defaultPrevented) return;
      const dx = previous.clientX - next.clientX;
      const dy = previous.clientY - next.clientY;
      // Preserve taps for cursor placement and avoid interrupting unfinished IME input.
      if (!panning && Math.hypot(dx, dy) < 6) return;
      if (!panning && !composing) input.blur();
      previous = next;
      const top = editor.getScrollTop();
      const left = editor.getScrollLeft();
      editor.handleWheel(dx, dy);
      // At the boundary a fresh swipe can still scroll the surrounding worksheet.
      if (panning || top !== editor.getScrollTop() || left !== editor.getScrollLeft()) {
        panning = true;
        event.preventDefault();
      }
    },
    { signal, passive: false }
  );
  host.addEventListener('touchend', stop, { signal });
  host.addEventListener('touchcancel', stop, { signal });
  return () => controller.abort();
}
