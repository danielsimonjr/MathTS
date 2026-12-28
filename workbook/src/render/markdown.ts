/**
 * Minimal, dependency-free Markdown → HTML for rendered documents. A small
 * subset (headings, paragraphs, bold/italic/code, fenced code, lists, links,
 * hr) — NOT CommonMark-complete. XSS-safe: text is HTML-escaped first, then
 * inline markers are applied to the escaped text, and link hrefs pass a strict
 * protocol allowlist (not a denylist).
 */

const MD_ESC_TEST_RE = /[&<>]/;
const MD_ESC_RE = /[&<>]/g;
const MD_ESC_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
};

function esc(s: string): string {
  if (!MD_ESC_TEST_RE.test(s)) return s;
  return s.replace(MD_ESC_RE, (c) => MD_ESC_MAP[c]!);
}

/**
 * Allow only http(s)/mailto absolute URLs and clearly-relative links; reject
 * protocol-relative (`//host`) and every other scheme, after percent-decoding +
 * lowercasing so encoded/cased tricks can't slip past.
 * The allowlist decision, returning the raw safe href (unescaped) or null.
 */
function sanitizeHrefRaw(href: string): string | null {
  const h = href.trim();
  let probe = h.replace(/&amp;/g, '&');
  try {
    probe = decodeURIComponent(probe);
  } catch {
    // malformed escape — inspect the raw form
  }

  if (probe.startsWith('//')) return null;

  try {
    const url = new URL(probe);
    if (url.protocol === 'http:' || url.protocol === 'https:' || url.protocol === 'mailto:') {
      return h;
    }
    return null;
  } catch {
    if (
      probe.startsWith('/') ||
      probe.startsWith('./') ||
      probe.startsWith('../') ||
      probe.startsWith('#')
    ) {
      return h;
    }
    return null;
  }
}

/** HTML: allowlisted href, quote-escaped for an attribute (or null to drop). */
function sanitizeHref(href: string): string | null {
  const raw = sanitizeHrefRaw(href);
  return raw === null ? null : raw.replace(/"/g, '&quot;');
}

const CODE_INLINE_RE = /`([^`]+)`/g;
const BOLD_INLINE_RE = /\*\*([^*]+)\*\*/g;
const ITALIC_INLINE_RE = /\*([^*]+)\*/g;
const LINK_INLINE_RE = /\[([^\]]*)\]\(([^)\s]+)\)/g;

function inline(escaped: string): string {
  let s = escaped;
  if (s.includes('`')) {
    s = s.replace(CODE_INLINE_RE, (_m, code) => `<code>${code}</code>`);
  }
  if (s.includes('*')) {
    if (s.includes('**')) {
      s = s.replace(BOLD_INLINE_RE, '<strong>$1</strong>');
    }
    if (s.includes('*')) {
      s = s.replace(ITALIC_INLINE_RE, '<em>$1</em>');
    }
  }
  if (s.includes('[')) {
    s = s.replace(LINK_INLINE_RE, (_m, text: string, href: string) => {
      const safe = sanitizeHref(href);
      return safe ? `<a href="${safe}">${text}</a>` : text;
    });
  }
  return s;
}

const HR = /^ {0,3}(-{3,}|\*{3,}|_{3,})\s*$/;
const HEADING = /^(#{1,6})\s+(.*)$/;
const UL = /^\s*[-*+]\s+/;
const OL = /^\s*\d+\.\s+/;
const TEX_SEC = ['\\section*', '\\subsection*', '\\subsubsection*', '\\paragraph'];

function isBlockStart(line: string): boolean {
  const trimmed = line.trim();
  if (trimmed === '' || trimmed.startsWith('```')) return true;
  return HEADING.test(line) || UL.test(line) || OL.test(line) || HR.test(line);
}

function splitLines(src: string): string[] {
  return src.includes('\r') ? src.replace(/\r\n?/g, '\n').split('\n') : src.split('\n');
}

/**
 * Convert a small Markdown subset to HTML. The subset is headings, paragraphs, bold,
 * italic, inline code, fenced code, lists, links and horizontal rules.
 *
 * The function escapes `&`, `<` and `>` in the text before it applies the inline
 * markers. A link keeps its `href` only if the target is an `http:`, `https:` or
 * `mailto:` URL, or a relative link that starts with `/`, `./`, `../` or `#`. The
 * function rejects a link that starts with `//`. Otherwise the function keeps only the
 * link text.
 *
 * @param src - The Markdown source.
 * @returns The HTML fragment. An empty string gives an empty string.
 */
export function markdownToHtml(src: string): string {
  if (!src) return '';
  const lines = splitLines(src);
  const out: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed.startsWith('```')) {
      const buf: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        buf.push(lines[i]);
        i++;
      }
      i++; // consume closing fence (or run off the end)
      out.push(`<pre><code>${esc(buf.join('\n'))}</code></pre>`);
      continue;
    }
    if (trimmed === '') {
      i++;
      continue;
    }
    if (HR.test(line)) {
      out.push('<hr>');
      i++;
      continue;
    }
    const h = HEADING.exec(line);
    if (h) {
      const lvl = h[1].length;
      out.push(`<h${lvl}>${inline(esc(h[2].trim()))}</h${lvl}>`);
      i++;
      continue;
    }
    if (UL.test(line)) {
      const items: string[] = [];
      while (i < lines.length && UL.test(lines[i])) {
        items.push(`<li>${inline(esc(lines[i].replace(UL, '')))}</li>`);
        i++;
      }
      out.push(`<ul>${items.join('')}</ul>`);
      continue;
    }
    if (OL.test(line)) {
      const items: string[] = [];
      while (i < lines.length && OL.test(lines[i])) {
        items.push(`<li>${inline(esc(lines[i].replace(OL, '')))}</li>`);
        i++;
      }
      out.push(`<ol>${items.join('')}</ol>`);
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && !isBlockStart(lines[i])) {
      para.push(lines[i]);
      i++;
    }
    out.push(`<p>${inline(esc(para.join(' ')))}</p>`);
  }

  return out.join('\n');
}

const TEX_ESC_TEST_RE = /[\\&%$#_{}~^]/;
const TEX_ESC_RE = /[\\&%$#_{}~^]/g;

/** Escape LaTeX specials in a single pass (an escape's own backslash/braces are never re-scanned). */
export function texEscape(s: string): string {
  if (!TEX_ESC_TEST_RE.test(s)) return s;
  return s.replace(TEX_ESC_RE, (c) => {
    switch (c) {
      case '\\':
        return '\\textbackslash{}';
      case '~':
        return '\\textasciitilde{}';
      case '^':
        return '\\textasciicircum{}';
      default:
        return `\\${c}`;
    }
  });
}

/**
 * Keep text inside a `verbatim` or `lstlisting` environment. The body is not escaped
 * (the environment prints it as is), but LaTeX ends the environment at the first exact
 * `\end{<env>}` in it. Each such sequence in the body gets a space after `\end`, so it
 * prints as text and cannot close the environment early.
 */
export function verbatimBody(body: string, env: 'verbatim' | 'lstlisting'): string {
  const needle = `\\end{${env}}`;
  if (!body.includes(needle)) return body;
  return body.split(needle).join(`\\end {${env}}`);
}

/** Escape a non-link prose span, then apply inline markers (their delimiters
 * survive texEscape, so escaping first is safe here). */
function escapeInlineNonLink(text: string): string {
  let s = texEscape(text);
  if (s.includes('`')) {
    s = s.replace(CODE_INLINE_RE, (_m, code: string) => `\\texttt{${code}}`);
  }
  if (s.includes('*')) {
    if (s.includes('**')) {
      s = s.replace(BOLD_INLINE_RE, '\\textbf{$1}');
    }
    if (s.includes('*')) {
      s = s.replace(ITALIC_INLINE_RE, '\\emph{$1}');
    }
  }
  return s;
}

function inlineTex(text: string): string {
  if (!text.includes('[')) {
    return escapeInlineNonLink(text);
  }
  // Links are handled on the RAW text so the href stays raw for sanitize + single-escape;
  // everything between/around links is escaped as prose.
  LINK_INLINE_RE.lastIndex = 0;
  let out = '';
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = LINK_INLINE_RE.exec(text)) !== null) {
    out += escapeInlineNonLink(text.slice(last, m.index));
    const raw = sanitizeHrefRaw(m[2]);
    out += raw
      ? `\\href{${texEscape(raw)}}{${escapeInlineNonLink(m[1])}}`
      : escapeInlineNonLink(m[1]);
    last = LINK_INLINE_RE.lastIndex;
  }
  if (last === 0) return escapeInlineNonLink(text);
  out += escapeInlineNonLink(text.slice(last));
  return out;
}

/** Minimal Markdown → LaTeX, same subset + safety discipline as markdownToHtml. */
export function markdownToTex(src: string): string {
  if (!src) return '';
  const lines = splitLines(src);
  const out: string[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();
    if (trimmed.startsWith('```')) {
      const buf: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        buf.push(lines[i]);
        i++;
      }
      i++;
      out.push(
        `\\begin{lstlisting}\n${verbatimBody(buf.join('\n'), 'lstlisting')}\n\\end{lstlisting}`
      );
      continue;
    }
    if (trimmed === '') {
      i++;
      continue;
    }
    if (HR.test(line)) {
      out.push('\\par\\noindent\\rule{\\linewidth}{0.4pt}\\par');
      i++;
      continue;
    }
    const h = HEADING.exec(line);
    if (h) {
      const lvl = Math.min(h[1].length, 4);
      out.push(`${TEX_SEC[lvl - 1]}{${inlineTex(h[2].trim())}}`);
      i++;
      continue;
    }
    if (UL.test(line)) {
      const items: string[] = [];
      while (i < lines.length && UL.test(lines[i])) {
        items.push(`  \\item ${inlineTex(lines[i].replace(UL, ''))}`);
        i++;
      }
      out.push(`\\begin{itemize}\n${items.join('\n')}\n\\end{itemize}`);
      continue;
    }
    if (OL.test(line)) {
      const items: string[] = [];
      while (i < lines.length && OL.test(lines[i])) {
        items.push(`  \\item ${inlineTex(lines[i].replace(OL, ''))}`);
        i++;
      }
      out.push(`\\begin{enumerate}\n${items.join('\n')}\n\\end{enumerate}`);
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && !isBlockStart(lines[i])) {
      para.push(lines[i]);
      i++;
    }
    out.push(inlineTex(para.join(' ')));
  }
  return out.join('\n\n');
}
