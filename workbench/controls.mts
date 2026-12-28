import { createElement, type IconNode } from 'lucide';

/** Look up a fixed control in the trusted page template. */
export function getControl<T extends HTMLElement = HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error('Missing control ' + id);
  return node as T;
}

/** Treat workbook data as plain text even if it contains markup. */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', style = '') {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  node.className = style;
  return node;
}

/** Make a decorative icon for a labelled control. */
export function icon(shape: IconNode) {
  return createElement(shape, { 'aria-hidden': 'true' });
}

/** Use one label for both the visible hint and assistive technology. */
export function action(label: string, click: () => void, style = '', shape?: IconNode) {
  const b = el('button', shape ? '' : label, style);
  b.type = 'button';
  b.title = label;
  b.setAttribute('aria-label', label);
  if (shape) b.append(icon(shape));
  b.onclick = click;
  return b;
}

/** Strip the Electron transport prefix from messages intended for the user. */
export function explain(error: unknown): string {
  return String(error instanceof Error ? error.message : error).replace(
    /^Error invoking remote method '[^']+': (?:Error: )?/,
    ''
  );
}

/** Wrap a native input with a label and a large hit target. */
export function field(text: string, entry: HTMLElement) {
  const label = el('label', text);
  label.append(entry);
  return label;
}

export const modal = getControl<HTMLDialogElement>('modal');
getControl('dismiss').onclick = () => modal.close();

/** Native dialog provides focus containment, Escape and restoration on dismissal. */
export function dialog(title: string, parts: HTMLElement[], submit?: () => void, label = 'Apply') {
  const form = getControl<HTMLFormElement>('fields');
  const warning = el('p', '', 'error');
  warning.role = 'alert';
  warning.hidden = true;
  form.replaceChildren(...parts, warning);
  getControl('heading').textContent = title;
  if (submit) {
    const buttons = el('div', '', 'pair-tools');
    const apply = el('button', label, 'primary');
    apply.type = 'submit';
    buttons.append(
      action('Cancel', () => modal.close()),
      apply
    );
    form.append(buttons);
  }
  form.onsubmit = (event) => {
    event.preventDefault();
    try {
      submit?.();
      modal.close();
    } catch (error) {
      warning.textContent = explain(error);
      warning.hidden = false;
    }
  };
  if (!modal.open) modal.showModal();
  form.querySelector<HTMLElement>('input,select,button')?.focus();
}
