import { app, BrowserWindow, Tray, Menu, Notification, ipcMain, dialog, nativeImage, powerMonitor, screen } from 'electron';
import * as path from 'path';
import * as fs from 'fs';
import * as os from 'os';

interface Note { id: string; title: string; body: string; date: string; time: string; color: string; type: string; prio: number; remind: number; fired: boolean }
interface Settings { alwaysOnTop: boolean; locked: boolean; ver: number; opacity: number; autoStart: boolean; sound: boolean; bounds: { x?: number; y?: number; width: number; height: number } }
const DEF: Settings = { alwaysOnTop: false, locked: false, ver: 2, opacity: 1, autoStart: false, sound: true, bounds: { width: 340, height: 520 } };
let data: { notes: Note[]; settings: Settings } = { notes: [], settings: { ...DEF } };
let win: BrowserWindow | null = null, tray: Tray | null = null, quitting = false;
const live = new Set<Notification>();
const iconPath = path.join(__dirname, '../build/icon.png');
const SMOKE = !!process.env.LAD_SMOKE; // chế độ tự kiểm tra khi build
if (SMOKE) app.setPath('userData', path.join(os.tmpdir(), 'lad-smoke-' + Date.now()));
const dataFile = () => path.join(app.getPath('userData'), 'lich-data.json');

// ----- Lưu trữ: JSON trong thư mục dữ liệu người dùng, ghi an toàn + bản sao .bak -----
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');
function clean(n: any): Note | null {
  if (!n || typeof n !== 'object' || !str(n.id, 64) || !str(n.title, 200).trim() || !/^\d{4}-\d{2}-\d{2}$/.test(n.date)) return null;
  const time = /^\d{2}:\d{2}$/.test(n.time) ? n.time : '';
  const remind = Number.isFinite(n.remind) ? Math.max(-1, Math.min(525600, Math.floor(n.remind))) : -1;
  return { id: str(n.id, 64), title: str(n.title, 200), body: str(n.body, 5000), date: n.date, time, color: /^#[0-9a-f]{6}$/i.test(n.color) ? n.color : '#2f6fed',
    type: str(n.type, 30) || 'Khác', prio: [0, 1, 2].includes(n.prio) ? n.prio : 1, remind: time ? remind : -1, fired: !!n.fired };
}
function load(): void {
  for (const f of [dataFile(), dataFile() + '.bak']) {
    try {
      const j = JSON.parse(fs.readFileSync(f, 'utf8'));
      data.notes = (Array.isArray(j.notes) ? j.notes : []).map(clean).filter((x: Note | null): x is Note => !!x);
      data.settings = { ...DEF, ...(j.settings || {}), bounds: { ...DEF.bounds, ...((j.settings || {}).bounds || {}) } };
      if (data.settings.ver !== 2) { data.settings.ver = 2; data.settings.bounds = { ...data.settings.bounds, width: DEF.bounds.width, height: DEF.bounds.height }; } // thu nhỏ cửa sổ một lần
      return;
    } catch { /* thử bản sao lưu */ }
  }
}
function save(): void {
  try {
    const f = dataFile(), tmp = f + '.tmp';
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(tmp, JSON.stringify(data));
    if (fs.existsSync(f)) fs.copyFileSync(f, f + '.bak');
    fs.renameSync(tmp, f);
  } catch (e) { dialog.showErrorBox('Lỗi lưu dữ liệu', String(e)); }
}

// ----- Cửa sổ -----
function createWindow(): void {
  const s = data.settings, b = { ...s.bounds };
  if (b.x !== undefined && b.y !== undefined) {
    const vis = screen.getAllDisplays().some(d => b.x! < d.bounds.x + d.bounds.width - 40 && b.x! + b.width > d.bounds.x + 40 && b.y! >= d.bounds.y - 10 && b.y! < d.bounds.y + d.bounds.height - 40);
    if (!vis) { delete b.x; delete b.y; }
  }
  win = new BrowserWindow({ ...b, minWidth: 300, minHeight: 420, frame: false, show: false, resizable: !s.locked, alwaysOnTop: s.alwaysOnTop, icon: iconPath, title: 'Lịch Âm Dương',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true } });
  win.setOpacity(Math.max(0.4, Math.min(1, s.opacity)));
  win.setMovable(!s.locked);
  win.loadFile(path.join(__dirname, '../dist-renderer/index.html'));
  win.once('ready-to-show', () => { if (!process.argv.includes('--hidden')) win?.show(); });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.on('close', e => { if (!quitting) { e.preventDefault(); win?.hide(); } });
  let t: NodeJS.Timeout | undefined;
  const keep = () => { clearTimeout(t); t = setTimeout(() => { if (win && !win.isMinimized()) { data.settings.bounds = win.getBounds(); save(); } }, 500); };
  win.on('moved', keep); win.on('resized', keep);
  if (SMOKE) { setTimeout(() => app.exit(2), 40000); win.webContents.once('did-finish-load', () => setTimeout(smoke, 1500)); }
}
// Tự kiểm tra: giao diện đã dựng, preload/IPC hoạt động, ghi chú được lưu xuống đĩa. Thoát mã 0 nếu đạt.
async function smoke(): Promise<void> {
  try {
    const r = await win!.webContents.executeJavaScript(`(async()=>{
      if(!window.api) return 'thiếu window.api'; if(!document.querySelector('.grid')) return 'chưa dựng lịch';
      const ok=await window.api.saveNote({id:'smoke1',title:'Kiểm thử',body:'',date:'2030-01-01',time:'',color:'#2f6fed',type:'Khác',prio:1,remind:-1,fired:false});
      const l=await window.api.listNotes(); return ok&&l.some(n=>n.id==='smoke1')?'OK':'lưu thất bại'})()`);
    const disk = JSON.parse(fs.readFileSync(dataFile(), 'utf8')).notes.some((n: Note) => n.id === 'smoke1');
    app.exit(r === 'OK' && disk ? 0 : 1);
  } catch { app.exit(1); }
}
function showWin(): void { if (!win) return; if (win.isMinimized()) win.restore(); win.show(); win.focus(); }
const send = (ch: string, ...a: unknown[]) => win?.webContents.send(ch, ...a);

function createTray(): void {
  tray = new Tray(nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 }));
  tray.setToolTip('Lịch Âm Dương');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Mở lịch', click: showWin },
    { label: 'Thêm ghi chú', click: () => { showWin(); send('command', 'new-note'); } },
    { label: 'Cài đặt', click: () => { showWin(); send('command', 'settings'); } },
    { type: 'separator' },
    { label: 'Thoát ứng dụng', click: () => { quitting = true; app.quit(); } },
  ]));
  tray.on('click', showWin);
}

// ----- Nhắc lịch chạy ở tiến trình chính (còn hoạt động khi cửa sổ ẩn dưới khay) -----
const dueMs = (n: Note) => { const [y, m, d] = n.date.split('-').map(Number), [h, mi] = n.time.split(':').map(Number); return new Date(y, m - 1, d, h, mi).getTime(); };
function notify(n: Note, test = false): void {
  if (!Notification.isSupported()) return;
  const nt = new Notification({ title: n.title, body: `${n.time ? n.time + ' · ' : ''}${n.date.split('-').reverse().join('/')}${n.body ? '\n' + n.body : ''}`.slice(0, 250), silent: !data.settings.sound, icon: iconPath });
  nt.on('click', () => { showWin(); if (!test) send('open-note', n.id); });
  nt.on('close', () => live.delete(nt));
  live.add(nt); nt.show();
}
function tick(): void {
  const now = Date.now(); let changed = false;
  for (const n of data.notes) {
    if (n.remind < 0 || !n.time || n.fired) continue;
    const d = dueMs(n);
    if (now >= d - n.remind * 60000) { n.fired = true; changed = true; if (now < d + 864e5) notify(n); } // bù nhắc bị lỡ trong 24 giờ
  }
  if (changed) { save(); send('notes-changed'); }
}

// ----- IPC có kiểm soát -----
function ipc(): void {
  ipcMain.handle('notes:list', () => data.notes);
  ipcMain.handle('notes:save', (_e, raw) => { const n = clean(raw); if (!n) return false; const i = data.notes.findIndex(x => x.id === n.id); i >= 0 ? (data.notes[i] = n) : data.notes.push(n); save(); tick(); return true; });
  ipcMain.handle('notes:delete', (_e, id) => { data.notes = data.notes.filter(n => n.id !== String(id)); save(); return true; });
  ipcMain.handle('settings:get', () => data.settings);
  ipcMain.handle('settings:set', (_e, p) => {
    const s = data.settings;
    if (typeof p?.alwaysOnTop === 'boolean') { s.alwaysOnTop = p.alwaysOnTop; win?.setAlwaysOnTop(p.alwaysOnTop); }
    if (typeof p?.opacity === 'number') { s.opacity = Math.max(0.4, Math.min(1, p.opacity)); win?.setOpacity(s.opacity); }
    if (typeof p?.locked === 'boolean') { s.locked = p.locked; win?.setMovable(!p.locked); win?.setResizable(!p.locked); }
    if (typeof p?.sound === 'boolean') s.sound = p.sound;
    if (typeof p?.autoStart === 'boolean') { s.autoStart = p.autoStart; app.setLoginItemSettings({ openAtLogin: p.autoStart, args: ['--hidden'] }); }
    save(); return s;
  });
  ipcMain.handle('win:minimize', () => win?.minimize());
  ipcMain.handle('win:hide', () => win?.hide());
  ipcMain.handle('notify:test', () => notify({ id: 'test', title: 'Thông báo thử', body: 'Thông báo hoạt động bình thường.', date: new Date().toISOString().slice(0, 10), time: '', color: '#2f6fed', type: '', prio: 1, remind: -1, fired: true }, true));
  ipcMain.handle('data:export', async () => {
    if (!win) return 'Lỗi';
    const r = await dialog.showSaveDialog(win, { defaultPath: 'lich-am-duong-sao-luu.json', filters: [{ name: 'JSON', extensions: ['json'] }] });
    if (r.canceled || !r.filePath) return 'Đã hủy';
    try { fs.writeFileSync(r.filePath, JSON.stringify({ v: 1, notes: data.notes }, null, 1)); return 'Đã xuất ' + data.notes.length + ' ghi chú.'; } catch (e) { return 'Không ghi được tệp: ' + e; }
  });
  ipcMain.handle('data:import', async () => {
    if (!win) return 'Lỗi';
    const r = await dialog.showOpenDialog(win, { properties: ['openFile'], filters: [{ name: 'JSON', extensions: ['json'] }] });
    if (r.canceled || !r.filePaths[0]) return 'Đã hủy';
    try {
      const j = JSON.parse(fs.readFileSync(r.filePaths[0], 'utf8'));
      const ids = new Set(data.notes.map(n => n.id)); let c = 0;
      for (const x of Array.isArray(j.notes) ? j.notes : []) { const n = clean(x); if (n && !ids.has(n.id)) { data.notes.push(n); ids.add(n.id); c++; } }
      save(); send('notes-changed'); return 'Đã khôi phục ' + c + ' ghi chú mới.';
    } catch { return 'Tệp sao lưu không hợp lệ.'; }
  });
}

app.setAppUserModelId('vn.lichamduong.app');
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', showWin);
  app.whenReady().then(() => {
    load(); ipc(); createWindow(); createTray();
    if (!SMOKE) app.setLoginItemSettings({ openAtLogin: data.settings.autoStart, args: ['--hidden'] });
    tick(); setInterval(tick, 15000);
    powerMonitor.on('resume', tick);
  });
  app.on('before-quit', () => { quitting = true; });
  app.on('window-all-closed', () => { /* giữ chạy nền ở khay hệ thống */ });
}
