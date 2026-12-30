import { mathMLDocument, parse } from '@danielsimonjr/mathts-expression';
import { mathmlToSvg } from '@danielsimonjr/sciengjs/math';
import { sanitizeSvg } from '../safe-svg.mjs';
import { serve } from './worker-channel.mjs';

// Parse expressions only. Opening a workbook must never evaluate a preview.
serve<string, string>((source) => {
  if (typeof source !== 'string' || !source.trim() || source.length > 2048) {
    throw new Error('Enter a MathTS expression of up to 2,048 characters to preview.');
  }
  const mathml = mathMLDocument(parse(source));
  if (new TextEncoder().encode(mathml).byteLength > 65_536) {
    throw new Error('Equation preview is too large. Try a shorter expression.');
  }
  return { value: sanitizeSvg(mathmlToSvg(mathml, 32_768).svg) };
});
