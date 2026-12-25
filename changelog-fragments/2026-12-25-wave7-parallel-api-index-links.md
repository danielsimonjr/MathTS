---
'@danielsimonjr/mathts': minor
---

Fixed the public API index link resolution so a wave-7 parallel page shadowing an
older function page does not redirect cross-package rows to the package overview:
the index now tries the record-package key before the plain-name fallback, and an
ambiguous plain name indexes the page of the one package whose record carries the
functions-export surface.
