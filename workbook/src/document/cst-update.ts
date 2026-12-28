import type { Workbook } from '../types.js';
import { serializeWorkbook } from './parser.js';
import { updateSource } from './update-source.js';
import { assertNoPollution } from './yaml-safe.js';

/**
 * Apply text edits using the same row ownership and round-trip checks as MDZ.
 * An explicit upgrade to v2 is available for plain text workbooks only.
 *
 * @param originalYaml - Original workbook source, or blank text for a new document.
 * @param next - Desired workbook, retaining the cells returned by the edit helpers.
 * @returns The updated YAML with untouched annotations and numeric tokens preserved.
 * @throws If the edit is ambiguous or the requested workbook cannot round-trip.
 */
export function updateWorkbookCst(originalYaml: string, next: Workbook): string {
  assertNoPollution(next);
  const source = originalYaml.trim() ? originalYaml : serializeWorkbook(next);
  return updateSource(Buffer.from(source), next, { allowUpgrade: true }).toString('utf8');
}
