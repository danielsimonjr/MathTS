/**
 * Programmatic Node API for MathTS Workbench.
 *
 * Exposes the headless document model, desktop host bridge, equation preview
 * worker wrapper, and scientific catalog without requiring Electron at import time.
 */
export { DesktopHost, suggestedName, type Dialogs } from './host.mjs';
export { Sheet, blank, starter } from './model.mjs';
export { preview } from './preview.mjs';
export {
  catalog,
  conversionValue,
  insertion,
  keypadRows,
  unitGroups,
  validPair,
  type Entry,
  type Insertion,
  type UnitGroup,
} from './catalog.mjs';
export type { OpenFile, Result, Run, SaveFile, Workbench } from './contract.mjs';
