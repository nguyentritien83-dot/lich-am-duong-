import { contextBridge, ipcRenderer } from 'electron';
const on = (ch: string, cb: (...a: any[]) => void) => { const h = (_e: unknown, ...a: any[]) => cb(...a); ipcRenderer.on(ch, h); return () => { ipcRenderer.removeListener(ch, h); }; };
contextBridge.exposeInMainWorld('api', {
  listNotes: () => ipcRenderer.invoke('notes:list'),
  saveNote: (n: unknown) => ipcRenderer.invoke('notes:save', n),
  deleteNote: (id: string) => ipcRenderer.invoke('notes:delete', id),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  setSettings: (p: unknown) => ipcRenderer.invoke('settings:set', p),
  minimize: () => ipcRenderer.invoke('win:minimize'),
  hide: () => ipcRenderer.invoke('win:hide'),
  testNotify: () => ipcRenderer.invoke('notify:test'),
  exportData: () => ipcRenderer.invoke('data:export'),
  importData: () => ipcRenderer.invoke('data:import'),
  onNotesChanged: (cb: () => void) => on('notes-changed', cb),
  onOpenNote: (cb: (id: string) => void) => on('open-note', cb),
  onCommand: (cb: (c: string) => void) => on('command', cb),
});
