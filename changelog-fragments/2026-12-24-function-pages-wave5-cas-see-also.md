### Fixed

- The See Also sections of all 418 wave 5 `functions/cas` pages now render
  like the earlier waves (#3020): a `## See Also` heading on its own line, a
  blank line, then the same links as real Markdown links that render
  clickable. 308 glued single-line sections, 86 code-span-wrapped link lists
  and 20 heading level bumps are corrected; 4 malformed pages (duplicated
  heading and link list inside a stray fenced code block) and 1 page with two
  stray fenced blocks are repaired. On Collect, Limit, Solve and symChol a
  bare first entry (`Expand`, `limit`, `solve`, `chol`) stays a code-span
  reference because no page exists to link. Zero pages match `^### See Also`,
  zero links remain wrapped in code spans, and every link target resolves
  with exact filename case (doc-test gate).
