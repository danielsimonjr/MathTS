import { contextBridge, ipcRenderer } from 'electron';
import type { Workbench } from './contract.mjs';

// Keep the IPC primitive private. No file path, callback or channel comes from the page.
const workbench: Workbench = {
  preview: (source) => ipcRenderer.invoke('workbench:preview', source),
  open: () => ipcRenderer.invoke('workbench:open'),
  save: (file) => ipcRenderer.invoke('workbench:save', file),
  exportHtml: (workbook, token) => ipcRenderer.invoke('workbench:exportHtml', workbook, token),
  run: (request) => ipcRenderer.invoke('workbench:run', request),
  cancel: (id) => ipcRenderer.invoke('workbench:cancel', id),
  release: (token) => ipcRenderer.invoke('workbench:release', token),
  dirty: (count) => ipcRenderer.send('workbench:dirty', count),
  convert: (value, from, to) => ipcRenderer.invoke('workbench:convert', value, from, to),
};

contextBridge.exposeInMainWorld('workbench', workbench);
