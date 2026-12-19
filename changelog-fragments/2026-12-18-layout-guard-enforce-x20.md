### Changed

- The layout check now rejects directories under `src` or `tests` with more than 25 direct tracked files unless an exception applies. It also rejects stale or invalid exceptions and any duplicate baseline entry (#2757, PR #72).
