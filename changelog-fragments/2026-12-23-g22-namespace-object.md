### Fixed

- **Compat G22:** a safe `evaluate` treats an undefined `mathWithTransform` as unreachable, matching the namespace that leaves out objects that group functions. Denied names still throw and are not own properties of the host `mathWithTransform` object.
