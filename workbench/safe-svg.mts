const MAX_OUTPUT_BYTES = 1024 * 1024;

/**
 * Strictly validate an SVG payload before exposing it to the renderer DOM.
 * Rejects scripts, event handlers, foreignObject, DOCTYPE/ENTITY, javascript:/vbscript: URIs,
 * external http(s)/protocol-relative href/src/url references, and payloads above 1 MiB.
 */
export function sanitizeSvg(svg: string): string {
  if (typeof svg !== 'string') {
    throw new Error('Expected SVG string output.');
  }
  const byteLength = new TextEncoder().encode(svg).byteLength;
  if (byteLength === 0 || byteLength > MAX_OUTPUT_BYTES) {
    throw new Error('SVG output exceeds the 1 MiB workbench limit.');
  }
  if (!svg.includes('<svg') || !svg.includes('</svg>')) {
    throw new Error('Invalid SVG output: missing <svg> root element.');
  }
  if (
    /<!(?:DOCTYPE|ENTITY)\b/i.test(svg) ||
    /<\s*(?:script|foreignObject|iframe|object|embed|applet|meta|link|base)\b/i.test(svg) ||
    /<[^!?][^>]*[\s/]on[a-z]+\s*=/i.test(svg) ||
    /(?:javascript|vbscript)\s*:/i.test(svg) ||
    /(?:^|[\s<])(?:xlink:)?(?:href|src|action|formaction|poster)\s*=\s*["']?\s*(?:https?:|\/\/|file:|ftp:|data:)/i.test(
      svg
    ) ||
    /@import\b/i.test(svg) ||
    /url\(\s*["']?\s*(?:https?:|\/\/|file:|ftp:|javascript:|vbscript:|data:)/i.test(svg) ||
    /expression\s*\(/i.test(svg)
  ) {
    throw new Error('SVG output rejected: contains disallowed active or external content.');
  }
  return svg;
}
