### Changed

- **The matrix bundle stays within its recorded size:** oversized CSR scratch still returns null so the caller can use the JS path, GPU staging sizes still round up with the same power-of-two loop, and the uniform-buffer release path keeps the same checks in a smaller form.
