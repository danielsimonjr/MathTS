### Fixed

- **`fromDMS` reads long degree text in linear time:** a long digit run that is not a DMS value is rejected without rescanning the fraction digits for every integer digit.
