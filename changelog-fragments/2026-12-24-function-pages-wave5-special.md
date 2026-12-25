### Added

- **Per-function reference pages for `functions/special` (#3020 wave 5):** the category joins
  the generator's `CATEGORIES`, adding 390 pages under
  `docs/reference/functions/functions/special/` (25 first-letter buckets plus an index). Every
  page's Details is grounded in the real implementation of the function it describes, the
  public-only surface filter is unchanged (390 of 395 special records are public API entries),
  and every `// =>` example value was computed against the built packages and checked by the
  doc-test at 1e-12 tolerance. Two names that differ only by case keep both pages
  (`MeijerG` and `meijerG` → the `-2` suffix). The API index now links these pages under the
  `functions` root entry point.
