export interface Note { id: string; title: string; body: string; date: string; time: string; color: string; type: string; prio: number; remind: number; fired: boolean }
export interface Settings { alwaysOnTop: boolean; locked: boolean; opacity: number; autoStart: boolean; sound: boolean }
export interface Api {
  listNotes(): Promise<Note[]>; saveNote(n: Note): Promise<boolean>; deleteNote(id: string): Promise<boolean>;
  getSettings(): Promise<Settings>; setSettings(p: Partial<Settings>): Promise<Settings>;
  minimize(): Promise<void>; hide(): Promise<void>; testNotify(): Promise<void>;
  exportData(): Promise<string>; importData(): Promise<string>;
  onNotesChanged(cb: () => void): () => void; onOpenNote(cb: (id: string) => void): () => void; onCommand(cb: (c: string) => void): () => void;
}
declare global { interface Window { api: Api } }
