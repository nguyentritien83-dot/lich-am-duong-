import { useState } from 'react';
import type { Note } from '../types';
import { COLORS, PRIO, TYPES } from '../util';

const STD = [-1, 0, 5, 10, 30, 60, 1440];
interface Props { note?: Note; date: string; onClose: () => void; onSaved: (date: string) => void }
export default function NoteEditor({ note, date, onClose, onSaved }: Props) {
  const [n, setN] = useState<Note>(note ?? { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), title: '', body: '', date, time: '', color: COLORS[0], type: TYPES[0], prio: 1, remind: 10, fired: false });
  const [custom, setCustom] = useState(!STD.includes(n.remind)), [err, setErr] = useState(''), [confirm, setConfirm] = useState(false);
  const set = <K extends keyof Note>(k: K, v: Note[K]) => setN(p => ({ ...p, [k]: v }));
  const save = async () => {
    if (!n.title.trim()) return setErr('Hãy nhập tiêu đề.');
    if (!n.date) return setErr('Hãy chọn ngày.');
    if (n.remind >= 0 && !n.time) return setErr('Hãy chọn giờ để bật nhắc nhở.');
    if (Number.isNaN(n.remind)) return setErr('Hãy nhập số phút nhắc trước.');
    const ok = await window.api.saveNote({ ...n, title: n.title.trim(), fired: false });
    ok ? onSaved(n.date) : setErr('Không lưu được ghi chú.');
  };
  const del = async () => { if (!confirm) return setConfirm(true); await window.api.deleteNote(n.id); onSaved(n.date); };
  return (
    <div className="ov" onMouseDown={e => e.target === e.currentTarget && onClose()}><div className="md" role="dialog">
      <h3>{note ? 'Sửa ghi chú' : 'Thêm ghi chú'}</h3>
      <label>Tiêu đề</label><input autoFocus value={n.title} onChange={e => set('title', e.target.value)} />
      <label>Nội dung chi tiết</label><textarea rows={3} value={n.body} onChange={e => set('body', e.target.value)} />
      <div className="f2">
        <div><label>Ngày</label><input type="date" value={n.date} onChange={e => set('date', e.target.value)} /></div>
        <div><label>Giờ</label><input type="time" value={n.time} onChange={e => set('time', e.target.value)} /></div>
        <div><label>Loại</label><select value={n.type} onChange={e => set('type', e.target.value)}>{TYPES.map(t => <option key={t}>{t}</option>)}</select></div>
        <div><label>Mức ưu tiên</label><select value={n.prio} onChange={e => set('prio', +e.target.value)}>{PRIO.map((t, i) => <option key={t} value={i}>{t}</option>)}</select></div>
      </div>
      <label>Nhắc nhở</label>
      <select value={custom ? 'c' : n.remind} onChange={e => { if (e.target.value === 'c') { setCustom(true); set('remind', 15); } else { setCustom(false); set('remind', +e.target.value); } }}>
        {[[-1, 'Không nhắc'], [0, 'Đúng giờ'], [5, 'Trước 5 phút'], [10, 'Trước 10 phút'], [30, 'Trước 30 phút'], [60, 'Trước 1 giờ'], [1440, 'Trước 1 ngày']].map(([v, t]) => <option key={v} value={v}>{t}</option>)}
        <option value="c">Tùy chỉnh…</option>
      </select>
      {custom && <input type="number" min={1} placeholder="Số phút nhắc trước" value={Number.isNaN(n.remind) ? '' : n.remind} onChange={e => set('remind', e.target.value === '' ? NaN : +e.target.value)} />}
      <label>Màu</label>
      <div className="sw">{COLORS.map(c => <button key={c} aria-label={'Màu ' + c} className={c === n.color ? 'on' : ''} style={{ background: c }} onClick={() => set('color', c)} />)}</div>
      {err && <div className="err">{err}</div>}
      <div className="acts">{note && <button className="btn d" onClick={del}>{confirm ? 'Xác nhận xóa?' : 'Xóa'}</button>}<span className="sp" /><button className="btn" onClick={onClose}>Hủy</button><button className="btn p" onClick={save}>Lưu</button></div>
    </div></div>);
}
