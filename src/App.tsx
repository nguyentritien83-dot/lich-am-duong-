import { useCallback, useEffect, useState } from 'react';
import type { Note, Settings } from './types';
import { addD, monday, parse, ymd } from './util';
import { dowName, holidays, lunFull, lunarOf } from './lunar';
import NoteEditor from './components/NoteEditor';
import { NotesList, SettingsPanel } from './components/Panels';

type Modal = null | { k: 'edit'; id?: string } | { k: 'list' } | { k: 'set' };
const midnight = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export default function App() {
  const [cur, setCur] = useState(midnight()), [sel, setSel] = useState(midnight());
  const [notes, setNotes] = useState<Note[]>([]), [st, setSt] = useState<Settings | null>(null), [modal, setModal] = useState<Modal>(null);
  const refresh = useCallback(() => { window.api.listNotes().then(setNotes).catch(() => setNotes([])); }, []);
  useEffect(() => {
    refresh(); window.api.getSettings().then(setSt);
    const u1 = window.api.onNotesChanged(refresh);
    const u2 = window.api.onOpenNote(async id => {
      const n = (await window.api.listNotes()).find(x => x.id === id);
      if (n) { setSel(parse(n.date)); setCur(parse(n.date)); setModal({ k: 'edit', id }); }
    });
    const u3 = window.api.onCommand(c => setModal(c === 'settings' ? { k: 'set' } : { k: 'edit' }));
    return () => { u1(); u2(); u3(); };
  }, [refresh]);

  const on = (d: Date) => notes.filter(n => n.date === ymd(d)).sort((a, b) => a.time.localeCompare(b.time));
  const first = new Date(cur.getFullYear(), cur.getMonth(), 1), start = monday(first);
  const cnt = Math.ceil(((first.getDay() + 6) % 7 + new Date(cur.getFullYear(), cur.getMonth() + 1, 0).getDate()) / 7) * 7;
  const today = ymd(new Date()), hs = holidays(sel), ns = on(sel);
  const patch = (p: Partial<Settings>) => window.api.setSettings(p).then(setSt);
  const pick = (d: Date) => { setSel(d); if (d.getMonth() !== cur.getMonth()) setCur(d); };
  const pending = notes.filter(n => n.remind >= 0 && !n.fired).length;

  return (
    <div className="app">
      <div className={'bar' + (st?.locked ? '' : ' drag')}>
        <span className="ttl">📅 Lịch Âm Dương</span><span className="sp" />
        <button title="Ghi chú" onClick={() => setModal({ k: 'list' })}>📝{pending > 0 && <b className="dot">{pending}</b>}</button>
        <button title="Cài đặt" onClick={() => setModal({ k: 'set' })}>⚙</button>
        <button title={st?.locked ? 'Mở khóa vị trí' : 'Khóa vị trí'} className={st?.locked ? 'on' : ''} onClick={() => st && patch({ locked: !st.locked })}>{st?.locked ? '🔒' : '🔓'}</button>
        <button title="Luôn ở trên cùng" className={st?.alwaysOnTop ? 'on' : ''} onClick={() => st && patch({ alwaysOnTop: !st.alwaysOnTop })}>📌</button>
        <button title="Thu nhỏ" onClick={() => window.api.minimize()}>–</button>
        <button title="Ẩn xuống khay hệ thống" className="x" onClick={() => window.api.hide()}>✕</button>
      </div>
      <div className="body">
        <div className="nav">
          <h1>Tháng {cur.getMonth() + 1} năm {cur.getFullYear()}</h1><span className="sp" />
          <button className="ib" aria-label="Tháng trước" onClick={() => setCur(new Date(cur.getFullYear(), cur.getMonth() - 1, 1))}>‹</button>
          <button className="btn" onClick={() => { setCur(midnight()); setSel(midnight()); }}>Hôm nay</button>
          <button className="ib" aria-label="Tháng sau" onClick={() => setCur(new Date(cur.getFullYear(), cur.getMonth() + 1, 1))}>›</button>
          <button className="ib p" title="Thêm ghi chú" aria-label="Thêm ghi chú" onClick={() => setModal({ k: 'edit' })}>+</button>
        </div>
        <div className="sub">Hôm nay: {lunFull(new Date())}</div>
        <div className="grid">
          {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((x, i) => <div key={x} className={'dow ' + (i === 5 ? 't7' : i === 6 ? 'cn' : '')}>{x}</div>)}
          {Array.from({ length: cnt }, (_, i) => {
            const d = addD(start, i), l = lunarOf(d), w = d.getDay(), k = ymd(d);
            const cls = ['c', w === 0 ? 'cn' : '', w === 6 ? 't7' : '', d.getMonth() !== cur.getMonth() ? 'o' : '', l.day === 1 ? 'm1' : '', l.day === 15 ? 'rm' : '', holidays(d).length ? 'h' : '', k === today ? 'td' : '', k === ymd(sel) ? 's' : ''].join(' ');
            return (
              <button key={k} className={cls} onClick={() => pick(d)} aria-label={`${dowName(d)} ${d.getDate()}/${d.getMonth() + 1}`}>
                <span className="n">{d.getDate()}</span><span className="l">{l.day === 1 ? `1/${l.month}${l.leap ? 'n' : ''}` : l.day}</span>
                <span className="nd">{on(d).slice(0, 3).map(n => <i key={n.id} style={{ background: n.color }} />)}</span>
              </button>);
          })}
        </div>
        <div className="info">
          <h2>{dowName(sel)}, {sel.getDate()}/{sel.getMonth() + 1}/{sel.getFullYear()}</h2>
          <div className="lu">{lunFull(sel)}</div>
          {hs.map(h => <div key={h} className="row hol">🎉 {h}</div>)}
          {ns.map(n => <div key={n.id} className="row" style={{ borderColor: n.color }} onClick={() => setModal({ k: 'edit', id: n.id })}><div><b>{n.title}</b><small>{n.time || 'Cả ngày'} · {n.type}{n.remind >= 0 ? ' · 🔔' : ''}</small></div></div>)}
          {!hs.length && !ns.length && <div className="empty">Không có sự kiện trong ngày này.</div>}
          <button className="btn" onClick={() => setModal({ k: 'edit' })}>+ Thêm</button>
        </div>
      </div>
      {modal?.k === 'edit' && <NoteEditor key={modal.id ?? 'new'} note={notes.find(n => n.id === modal.id)} date={ymd(sel)} onClose={() => setModal(null)} onSaved={d => { refresh(); setSel(parse(d)); setCur(parse(d)); setModal(null); }} />}
      {modal?.k === 'list' && <NotesList notes={notes} sel={sel} onPick={n => setModal({ k: 'edit', id: n.id })} onClose={() => setModal(null)} />}
      {modal?.k === 'set' && st && <SettingsPanel st={st} patch={patch} onClose={() => setModal(null)} />}
    </div>);
}
