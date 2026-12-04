### Fixed

Register the compatibility parser's string-to-Node conversion when a parser-dependent factory first loads. Direct `createParse` calls now preserve an existing conversion and report the MathJS duplicate-registration error.
