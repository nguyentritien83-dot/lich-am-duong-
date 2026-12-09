import { useState } from 'react';
import type { Note, Settings } from '../types';
import { monday, parse, ymd } from '../util';

export function NotesList({ notes, sel, onPick, onClose }: { notes: Note[]; sel: Date; onPick: (n: Note) => void; onClose: () => void }) {
  const [q, setQ] = useState(''), [sc, setSc] = useState<'all' | 'day' | 'week' | 'month'>('all');
  const inR = (n: Note) => { const d = parse(n.date); return sc === 'day' ? n.date === ymd(sel) : sc === 'week' ? ymd(monday(d)) === ymd(monday(sel)) : sc === 'month' ? d.getMonth() === sel.getMonth() && d.getFullYear() === sel.getFullYear() : true; };
  const L = notes.filter(n => inR(n) && (n.title + n.body + n.type).toLowerCase().includes(q.toLowerCase())).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  return (
    <div className="ov" onMouseDown={e => e.target === e.currentTarget && onClose()}><div className="md">
      <h3>Ghi chú và lịch nhắc</h3>
      <input placeholder="Tìm kiếm ghi chú…" value={q} onChange={e => setQ(e.target.value)} />
      <div className="seg">{([['all', 'Tất cả'], ['day', 'Ngày'], ['week', 'Tuần'], ['month', 'Tháng']] as const).map(([k, t]) => <button key={k} className={sc === k ? 'on' : ''} onClick={() => setSc(k)}>{t}</button>)}</div>
      {L.map(n => <div key={n.id} className="row" style={{ borderColor: n.color }} onClick={() => onPick(n)}><div><b>{n.title}</b><small>{n.date.split('-').reverse().join('/')} {n.time} · {n.type}{n.remind >= 0 ? (n.fired ? ' · đã nhắc' : ' · 🔔 sắp nhắc') : ''}</small></div></div>)}
      {!L.length && <div className="empty">Chưa có ghi chú phù hợp.</div>}
      <div className="acts"><button className="btn" onClick={onClose}>Đóng</button></div>
    </div></div>);
}

export function SettingsPanel({ st, patch, onClose }: { st: Settings; patch: (p: Partial<Settings>) => void; onClose: () => void }) {
  const [msg, setMsg] = useState('');
  return (
    <div className="ov" onMouseDown={e => e.target === e.currentTarget && onClose()}><div className="md">
      <h3>Cài đặt</h3>
      <label className="ck"><input type="checkbox" checked={st.alwaysOnTop} onChange={e => patch({ alwaysOnTop: e.target.checked })} /> Luôn ở trên cùng</label>
      <label className="ck"><input type="checkbox" checked={st.locked} onChange={e => patch({ locked: e.target.checked })} /> Khóa vị trí và kích thước cửa sổ</label>
      <label className="ck"><input type="checkbox" checked={st.autoStart} onChange={e => patch({ autoStart: e.target.checked })} /> Tự chạy cùng Windows (khởi động ẩn dưới khay)</label>
      <label className="ck"><input type="checkbox" checked={st.sound} onChange={e => patch({ sound: e.target.checked })} /> Phát âm thanh khi nhắc</label>
      <label>Độ mờ cửa sổ: {Math.round(st.opacity * 100)}%</label>
      <input type="range" min={40} max={100} value={Math.round(st.opacity * 100)} onChange={e => patch({ opacity: +e.target.value / 100 })} />
      <div className="acts left"><button className="btn" onClick={() => window.api.testNotify()}>Gửi thông báo thử</button></div>
      <h3>Sao lưu và khôi phục</h3>
      <div className="acts left"><button className="btn" onClick={async () => setMsg(await window.api.exportData())}>Xuất dữ liệu…</button><button className="btn" onClick={async () => setMsg(await window.api.importData())}>Khôi phục từ tệp…</button></div>
      {msg && <div className="lu">{msg}</div>}
      <div className="lu">Nút ✕ chỉ ẩn lịch xuống khay hệ thống để lịch nhắc vẫn chạy. Chọn “Thoát ứng dụng” ở biểu tượng khay để tắt hẳn.</div>
      <div className="acts"><button className="btn" onClick={onClose}>Đóng</button></div>
    </div></div>);
}
