import { readdirSync } from 'node:fs';
import { join } from 'node:path';

// Electron's binaries can carry a linker signature without the resource seal
// of the enclosing framework. Sign nested code before sealing each bundle.
export function signMacApp(appDir, run) {
  const sign = (path) => run('codesign', ['--force', '--sign', '-', '--timestamp=none', path]);
  const helpers = new Set(['app_shim_loader', 'chrome_crashpad_handler', 'ShipIt']);
  function visit(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        visit(path);
        // Signing the bundle also signs its main executable. Never traverse
        // framework symlinks (e.g. Versions/Current) a second time.
        if (/\.(framework|app|xpc)$/.test(entry.name)) sign(path);
      } else if (entry.isFile() && (entry.name.endsWith('.dylib') || helpers.has(entry.name))) {
        sign(path);
      }
    }
  }
  visit(join(appDir, 'Contents', 'Frameworks'));
  sign(appDir);
  run('codesign', ['--verify', '--deep', '--strict', '--verbose=3', appDir]);
}
