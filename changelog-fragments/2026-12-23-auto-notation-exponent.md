### Fixed

- **Auto notation leaves an uppercase exponent unchanged:** trailing fraction zeros are stripped only when every character after the point, up to a lowercase `e` or the end, is a digit. `1.20E50` stays `1.20E50`.
