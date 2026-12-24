/**
 * Shared colors and base styles for the generated MathTS site pages.
 *
 * The palette, fonts, borders and radii follow the default TypeDoc theme, which the fourJS
 * API site (https://danielsimonjr.com/fourJS/api/) uses, so the two project sites look
 * alike. Pages are light by default and switch to the dark palette when the reader's
 * system prefers a dark scheme.
 */

/** The light palette: TypeDoc's light theme colors mapped onto the site's variable names. */
const LIGHT = `--bg: #f2f4f8; --surface: #eff0f1; --surface-active: #d6d8da; --border: #c5c7c9;
  --text: #222; --text-strong: #000; --text2: #5e5e5e; --accent: #1f70c2; --focus: #3584e4;
  --green: #108024; --purple: #572be7; --orange: #a55c0e; --pink: #be3989; --red: #cf222e;
  --code-bg: #eff0f1; color-scheme: light;`;

/** The dark palette: TypeDoc's dark theme colors mapped onto the site's variable names. */
const DARK = `--bg: #2b2e33; --surface: #1e2024; --surface-active: #5d5d6a; --border: #9096a2;
  --text: #f5f5f5; --text-strong: #fff; --text2: #dddddd; --accent: #00aff4; --focus: #4c97f2;
  --green: #6cff87; --purple: #a280ff; --orange: #e07d13; --pink: #ff4db8; --red: #ff6b6b;
  --code-bg: #1e2024; color-scheme: dark;`;

/**
 * Base CSS shared by every generated page: the palette, the page body, links, code, the
 * search box, the header bar and the footer. Each page appends its own layout rules.
 */
export const THEME_CSS = `:root { ${LIGHT} }
@media (prefers-color-scheme: dark) { :root { ${DARK} } }
* { margin: 0; padding: 0; box-sizing: border-box; }
html { scroll-behavior: smooth; }
body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji'; font-size: 16px; background: var(--bg); color: var(--text); line-height: 1.6; }
h1, h2, h3 { line-height: 1.2; color: var(--text-strong); }
a { color: var(--accent); text-decoration: none; }
a:hover { text-decoration: underline; }
*:focus-visible { outline: 2px solid var(--focus); }
code, pre, .mono { font-family: Menlo, Monaco, Consolas, 'Courier New', monospace; }
code { background: var(--code-bg); padding: 0.2em 0.4em; border-radius: 0.8em; font-size: 0.875rem; }
.search-box { width: 100%; padding: 0.6rem 1rem; background: var(--surface); border: 1px solid var(--border); border-radius: 0.8em; color: var(--text); font-size: 1rem; margin: 1.5rem 0; }
.search-box:focus { outline: none; border-color: var(--focus); box-shadow: 0 0 0 1px var(--focus); }
header { border-bottom: 1px solid var(--border); }
footer { margin-top: 3rem; padding: 1rem 0; border-top: 1px solid var(--border); color: var(--text2); font-size: 0.85rem; text-align: center; }`;
