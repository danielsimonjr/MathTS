### Fixed

- compat, functions: `string` of an array is typed as an array of strings (nested to the input depth) instead of `string`, and the chain method `pickRandom` holds the element type (`pickRandom()`) or an array of it (`pickRandom(count)`) instead of `unknown[]`, as both mathjs 15.3.0 and compat return (Refs #2484, Refs #1855).
