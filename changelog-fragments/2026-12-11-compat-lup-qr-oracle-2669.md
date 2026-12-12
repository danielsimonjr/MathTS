### Changed

- compat: `lup` and `qr` are pinned against mathjs 15.3.0 and the native `functions` versions; native differs on 37 of 96 measured calls, so the compat ports stay and their headers record why (Refs #2669).
