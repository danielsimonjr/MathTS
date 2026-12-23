### Changed

- **CI:** the full Node test run is split over four jobs for each Node version, and the coverage run of `functions` over two. As single jobs they took up to their limits of 50 and 30 minutes, and one run was cancelled there with no failed test.
