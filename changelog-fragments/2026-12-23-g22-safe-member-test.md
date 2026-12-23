### Fixed

- **The compat G22 denylist test matches the safe expression namespace (#2992)**: the namespace of a
  `{ safe: true }` evaluation no longer holds objects that group functions, so `mathWithTransform`
  is an undefined symbol there. The test read a member of it and failed on `main`. It now requires
  that the member path has no base, for the plain and the escaped name.
