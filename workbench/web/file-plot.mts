import { line, bar, scatter } from '@danielsimonjr/mathts-plot';

/** Resolve the workbook chart adapter's only lazy dependency via a bundled ESM import. */
export function createRequire() {
  return (name: string) => {
    if (name !== '@danielsimonjr/mathts-plot') throw new Error('Unsupported chart dependency');
    return { line, bar, scatter };
  };
}

// The chart renderer needs only this one helper from the CLI.
export { reportErrorText as errMessage } from '../report-error.mjs';
