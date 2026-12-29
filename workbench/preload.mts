import { contextBridge, ipcRenderer } from 'electron';
import type { Workbench } from './contract.mjs';

// Keep the IPC primitive private. No file path, callback or channel comes from the page.
const workbench: Workbench = {
  preview: (source) => ipcRenderer.invoke('workbench:preview', source),
  open: () => ipcRenderer.invoke('workbench:open'),
  importStructured: () => ipcRenderer.invoke('workbench:importStructured'),
  save: (file) => ipcRenderer.invoke('workbench:save', file),
  exportHtml: (workbook, token) => ipcRenderer.invoke('workbench:exportHtml', workbook, token),
  exportFormat: (workbook, format, token, statuses) =>
    ipcRenderer.invoke('workbench:exportFormat', workbook, format, token, statuses),
  exportScene: (spec, format, title) =>
    ipcRenderer.invoke('workbench:exportScene', spec, format, title),
  renderGraph: (cells, statuses, format) =>
    ipcRenderer.invoke('workbench:renderGraph', cells, statuses, format),
  renderDiagram: (spec, format) => ipcRenderer.invoke('workbench:renderDiagram', spec, format),
  configureBackend: (preference) => ipcRenderer.invoke('workbench:configureBackend', preference),
  backendDiagnostics: () => ipcRenderer.invoke('workbench:backendDiagnostics'),
  run: (request) => ipcRenderer.invoke('workbench:run', request),
  cancel: (id) => ipcRenderer.invoke('workbench:cancel', id),
  release: (token) => ipcRenderer.invoke('workbench:release', token),
  dirty: (count) => ipcRenderer.send('workbench:dirty', count),
  convert: (value, from, to) => ipcRenderer.invoke('workbench:convert', value, from, to),
};

contextBridge.exposeInMainWorld('workbench', workbench);
