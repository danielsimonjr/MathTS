### Changed

- **Publish workflow:** the build and the npm publish run in separate jobs. The pack job builds only a commit of the default branch and takes Bun from the release download. The publish job holds the npm token and runs no repository install. A version that is already on npm is skipped.
