### Changed

- compat: `multiply` of two dense number matrices (or arrays) now runs on the native `backendManager.multiply` of `@danielsimonjr/mathts-matrix`. The native digits equal mathjs 15.3.0; the one difference, a `-0` entry whose every product is `-0`, is restored in the adapter. Other inputs keep the mathjs port (Refs #2669, Refs #1855).
