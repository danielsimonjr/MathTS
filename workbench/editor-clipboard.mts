import { KeyCode, KeyMod, type CodeEditor } from '@danielsimonjr/fourjs-ui/editor';

/**
 * FourJS keyboard shortcuts use the native clipboard, but the default menu
 * actions use an editor-local buffer. Keep both paths on the source textarea.
 */
export function installEditorClipboard(editor: CodeEditor, status: HTMLElement): void {
  const input = editor.domRenderer?.getInputElement();
  if (!(input instanceof HTMLTextAreaElement)) return;
  const doc = input.ownerDocument;
  const original = status.textContent;
  status.role = 'status';
  const clearHint = () => {
    if (status.textContent !== original) status.textContent = original;
  };
  editor.onDidBlurEditorText(clearHint);
  editor.onDidChangeModelContent(clearHint);

  const commands = [
    ['Cut', KeyCode.KeyX, 'X'],
    ['Copy', KeyCode.KeyC, 'C'],
    ['Paste', KeyCode.KeyV, 'V'],
  ] as const;
  commands.forEach(([label, code, key], index) => {
    editor.addAction({
      id: 'editor.action.clipboard' + label + 'Action',
      label,
      keybindings: [KeyMod.CtrlCmd | code],
      contextMenuGroupId: '9_cutcopypaste',
      contextMenuOrder: index + 1,
      run: () => {
        editor.focus();
        if (doc.activeElement !== input) return;
        // Native copy/cut dispatch ClipboardEvents with FourJS's selection
        // and whole-line semantics. Paste requires a trusted user gesture.
        if (label !== 'Paste' && doc.execCommand(label.toLowerCase())) return;
        const modifier = navigator.platform.startsWith('Mac') ? '⌘' : 'Ctrl+';
        status.textContent = 'Press ' + modifier + key + ' to ' + label.toLowerCase();
      },
    });
  });
}
