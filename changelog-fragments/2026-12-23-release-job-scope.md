### Changed

- **Release workflow:** the version job runs only on the default branch. The checkout keeps no credential during install, Bun comes from the release download, and the git push credential is present only for the tag step.
