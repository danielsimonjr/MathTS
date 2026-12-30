import { BookOpenText, Download, File, ArrowLeftRight, ExternalLink } from 'lucide';
import { action, dialog, el, getControl, icon, modal } from '../controls.mjs';

declare const __WORKBENCH_VERSION__: string;
declare const __INSTALLERS_READY__: boolean;

interface InstallEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}
let offer: InstallEvent | undefined;
let installed = matchMedia('(display-mode: standalone)').matches;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  offer = e as InstallEvent;
  if (modal.open && offline.isConnected) showInstall();
});
window.addEventListener('appinstalled', () => {
  offer = undefined;
  installed = true;
  if (modal.open && offline.isConnected) showInstall();
});

function link(label: string, href: string) {
  const a = el('a', label);
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.append(icon(ExternalLink));
  return a;
}

const releases = 'https://github.com/danielsimonjr/MathTS/releases';
const tag = encodeURIComponent('@danielsimonjr/mathts-workbench@' + __WORKBENCH_VERSION__);
const downloads = [
  ['Windows · x64', 'MathTS-Workbench-Setup-x64.exe'],
  ['macOS · Apple silicon', 'MathTS-Workbench-arm64.dmg'],
  ['macOS · Intel', 'MathTS-Workbench-x64.dmg'],
  ['Linux · x64', 'MathTS-Workbench-linux-x64.tar.gz'],
];

const offline = el('p', '', 'offline-state');
offline.role = 'status';

function showInstall() {
  const web = el('section', '', 'install-options');
  web.append(el('h3', 'Web app'), offline);
  if (installed) web.append(el('p', 'MathTS Workbench is installed on this device.'));
  else if (offer) {
    const button = action(
      'Install web app',
      async () => {
        const prompt = offer;
        if (!prompt) return;
        offer = undefined;
        button.disabled = true;
        try {
          await prompt.prompt();
          if ((await prompt.userChoice).outcome === 'accepted') installed = true;
        } catch {
          /* The browser can revoke eligibility between opening the menu and clicking. */
        }
        if (modal.open && button.isConnected) showInstall();
      },
      'primary'
    );
    web.append(button);
  } else {
    web.append(
      el(
        'p',
        'On iPhone or iPad, open this page in Safari and choose Share → Add to Home Screen. On Android or desktop, choose Install app or Add to Home screen in your browser menu when available.'
      )
    );
  }
  const desktop = el('section', '', 'install-options');
  desktop.append(el('h3', 'Desktop app'));
  if (__INSTALLERS_READY__) {
    desktop.append(
      el(
        'p',
        'Windows builds are unsigned. macOS builds are not notarized. Check the SHA-256 sums on GitHub before installing.'
      )
    );
    for (const [label, file] of downloads)
      desktop.append(link(label, releases + '/download/' + tag + '/' + file));
    desktop.append(link('Release notes and checksums', releases + '/tag/' + tag));
  } else desktop.append(link('Workbench releases on GitHub', releases + '?q=mathts-workbench'));
  dialog('Install MathTS Workbench', [web, desktop]);
}

function setupOffline() {
  offline.textContent =
    'Offline installation requires a supported browser and a secure connection.';
  if (!isSecureContext || !('serviceWorker' in navigator)) return;
  offline.textContent = 'Preparing offline tools on this device…';
  const unavailable = () => {
    offline.textContent = 'Offline setup is unavailable. Reopen the app online to retry.';
  };
  void navigator.serviceWorker
    .register('./sw.js', { scope: './', updateViaCache: 'none' })
    .then((reg) => {
      if (!reg.active && reg.installing) {
        const worker = reg.installing;
        worker.addEventListener('statechange', () => {
          if (worker.state === 'redundant') unavailable();
        });
      }
      return navigator.serviceWorker.ready;
    })
    .then(() => {
      offline.textContent = 'Ready offline. Save your workbook to keep your edits.';
    })
    .catch(unavailable);
}

function fileMenu() {
  const entries = [
    ['New workbook', 'new'],
    ['Open workbook', 'open'],
    ['Save workbook', 'save'],
    ['Save as…', 'save-options'],
    ['Export HTML', 'export'],
    ['Export and import…', 'export-options'],
  ];
  dialog(
    'File',
    entries.map(([name, id]) =>
      action(
        name,
        () => {
          // These pickers reuse the open dialog. A delayed close event would dispose the new picker.
          if (id !== 'save-options' && id !== 'export-options') modal.close();
          getControl(id).click();
        },
        'choice'
      )
    )
  );
}

export function installBrowserTools() {
  const install = action('Install Workbench', showInstall, 'web-install', Download);
  install.append(el('span', 'Install'));
  const reference = link('Function Reference', '../');
  reference.setAttribute('aria-label', 'Function Reference');
  reference.title = 'Function Reference';
  reference.className = 'web-reference';
  reference.replaceChildren(icon(BookOpenText), el('span', 'Reference'));
  const file = action('File menu', fileMenu, 'web-file', File);
  file.append(el('span', 'File'));
  getControl('settings').before(reference, install);
  getControl('library-toggle').after(file);
  getControl('export-options').title = 'Export and import formats';
  const convert = getControl('convert');
  const toggle = action(
    'Toggle unit converter',
    () => {
      const expanded = convert.classList.toggle('expanded');
      toggle.setAttribute('aria-expanded', String(expanded));
    },
    'convert-toggle',
    ArrowLeftRight
  );
  toggle.append(el('span', 'Convert'));
  toggle.setAttribute('aria-controls', 'convert');
  toggle.setAttribute('aria-expanded', 'false');
  getControl('keypad-toggle').after(toggle);
  setupOffline();
}
