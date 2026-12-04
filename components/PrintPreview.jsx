'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CHANNEL_ORDER, STATUSES, cats, fmt, nowISO, ymd, isBookingCountdown } from '@/lib/census';
import { IconBack, IconPrinter } from './Icons';

const MM_TO_PX = 96 / 25.4;
const A4_W_PX = 210 * MM_TO_PX;

/* ---------- แบบบันทึกผู้ป่วยรายคน (A4 แนวตั้ง) ---------- */
function PatientDoc({ p, userName, pageRef }){
  const docNo = `IPC-${String(p.hn || '-').trim()}-${ymd()}`;
  const Cell = ({ k, v, full, left, last, big }) => (
    <div className={`doc-cell ${full ? 'full' : ''} ${left ? 'left' : ''} ${last ? 'last' : ''}`}>
      <span className="doc-k">{k}</span><span className={`doc-v ${big ? 'big' : ''}`}>{v || '-'}</span>
    </div>
  );
  const Checks = ({ list, current }) => (
    <div className="doc-checks">
      {list.map(([val, label]) => (
        <span key={val} className={`doc-check ${val === current ? 'on' : ''}`}><i>{val === current ? '✓' : ''}</i>{label}</span>
      ))}
    </div>
  );
  const booking = isBookingCountdown(p);

  return (
    <article className="a4-page" id="ppPage" ref={pageRef}>
      <header className="doc-head">
        <div className="doc-brand">
          <span className="doc-logo" role="img" aria-label="โลโก้โรงพยาบาลหาดใหญ่"></span>
          <div className="doc-org"><b>โรงพยาบาลหาดใหญ่</b><span>หอผู้ป่วยอายุรกรรมชาย 428 และ 430</span></div>
        </div>
        <div className="doc-title"><b>แบบบันทึกข้อมูลผู้ป่วยรับใหม่</b><span>PATIENT ADMISSION RECORD</span></div>
      </header>
      <div className="doc-meta"><span>เลขที่เอกสาร: {docNo}</span><span>วันที่พิมพ์: {fmt(nowISO())}</span></div>

      <div className="doc-hero">
        <div><small>ชื่อ - นามสกุลผู้ป่วย</small><div className="name">{`${p.firstName || ''} ${p.lastName || ''}`.trim() || '-'}</div></div>
        <div className="hn"><small>Hospital Number (HN)</small><b>{p.hn || '-'}</b></div>
      </div>

      <section className="doc-sec">
        <h3>ข้อมูลการรับผู้ป่วย</h3>
        <div className="doc-grid">
          <div className="doc-cell full"><span className="doc-k">ประเภทผู้ป่วย</span><Checks list={CHANNEL_ORDER.map(k => [k, cats[k].label])} current={p.category} /></div>
          <Cell k="มาจากวอร์ด / แหล่งที่มา" v={p.fromWard} left />
          <Cell k="วอร์ดที่จอง Admit" v={p.targetWard ? `Ward ${p.targetWard}` : '-'} />
          <Cell k="วัน / เวลา Admit" v={fmt(p.admitAt)} left />
          <Cell k="พยาบาลผู้บันทึก" v={p.nurse} />
          <div className="doc-cell full last"><span className="doc-k">สถานะปัจจุบัน</span><Checks list={STATUSES.map(x => [x, x])} current={p.status} /></div>
        </div>
      </section>

      <section className="doc-sec">
        <h3>การวินิจฉัยและแผนการดูแล</h3>
        <div className="doc-grid">
          <Cell k="Diagnosis (Dx)" v={p.dx} full big />
          <Cell k="หมายเหตุ / แผนการดูแล" v={p.note || '-'} full last />
        </div>
      </section>

      <section className="doc-sec">
        <h3>ข้อมูลการบันทึกในระบบ</h3>
        <div className="doc-grid">
          <Cell k="บันทึกครั้งแรกโดย" v={p.createdBy} left />
          <Cell k="บันทึกครั้งแรกเมื่อ" v={fmt(p.createdAt)} />
          <Cell k="แก้ไขข้อมูลล่าสุด" v={fmt(p.updatedAt)} left last />
          <Cell k={booking ? 'หมดเวลาจอง (ครบ 24 ชม.)' : 'ลบออกจากระบบอัตโนมัติ (ครบ 7 วัน)'} v={fmt(p.expiresAt)} last />
        </div>
      </section>

      <div className="doc-sign">
        <div className="doc-sign-box">
          <div className="line"></div>
          <div>( {p.nurse || '..............................................'} )</div>
          <div className="role">พยาบาลผู้บันทึก</div>
          <div>วันที่ ........ / ........ / ............</div>
        </div>
        <div className="doc-sign-box">
          <div className="line"></div>
          <div>( .............................................. )</div>
          <div className="role">พยาบาลผู้รับผู้ป่วย / ผู้รับเวร</div>
          <div>วันที่ ........ / ........ / ............</div>
        </div>
      </div>

      <footer className="doc-foot">
        <span>พิมพ์โดย {userName || '-'} · Inpatient Census Ward 428 &amp; 430</span>
        <span className="conf">เอกสารภายใน · ข้อมูลผู้ป่วยเป็นความลับ</span>
        <span>หน้า 1 / 1</span>
      </footer>
    </article>
  );
}

/* ---------- รายชื่อตามช่อง (A4 แนวนอน) ---------- */
function ChannelDoc({ k: key, list, userName, pageRef }){
  const isAll = key === 'all';
  const label = isAll ? 'ทุกช่อง (ช่องที่ 1 – 3)' : `ช่องที่ ${cats[key].num} · ${cats[key].label}`;
  const docNo = `IPC-CH${isAll ? 'ALL' : cats[key].num}-${ymd()}`;
  const nWait = list.filter(p => p.status === 'จอง Admit').length;
  const nIn = list.filter(p => p.status === 'รับเข้าวอร์ดแล้ว').length;
  const groups = isAll
    ? CHANNEL_ORDER.map(k => ({ k, items: list.filter(p => p.category === k) })).filter(g => g.items.length)
    : [{ k: key, items: list }];

  let n = 0;
  const rows = [];
  groups.forEach(g => {
    if (isAll) rows.push(<tr key={`g-${g.k}`} className="grp"><td colSpan={10}>ช่องที่ {cats[g.k].num} · {cats[g.k].label} — {g.items.length} ราย</td></tr>);
    g.items.forEach(p => {
      n += 1;
      const st = p.status === 'รับเข้าวอร์ดแล้ว' ? 'in' : p.status === 'จอง Admit' ? 'wait' : 'oth';
      rows.push(
        <tr key={p.id}>
          <td className="c">{n}</td>
          <td><b>{p.firstName} {p.lastName}</b></td>
          <td className="hn">{p.hn}</td>
          <td>{p.fromWard || '-'}</td>
          <td>Ward {p.targetWard || '-'}</td>
          <td>{p.dx || '-'}</td>
          <td className="mut">{p.note || '-'}</td>
          <td>{fmt(p.admitAt)}</td>
          <td><span className={`chip ${st}`}>{p.status}</span></td>
          <td>{p.nurse || '-'}</td>
        </tr>
      );
    });
  });

  return (
    <article className="a4-page land chdoc" id="ppPage" ref={pageRef}>
      <header className="doc-head">
        <div className="doc-brand">
          <span className="doc-logo" role="img" aria-label="โลโก้โรงพยาบาลหาดใหญ่"></span>
          <div className="doc-org"><b>โรงพยาบาลหาดใหญ่</b><span>หอผู้ป่วยอายุรกรรมชาย 428 และ 430</span></div>
        </div>
        <div className="doc-title"><b>รายชื่อผู้ป่วยรับเข้าตามช่อง</b><span>INPATIENT CENSUS · CHANNEL LIST</span></div>
      </header>
      <div className="doc-meta"><span>เลขที่เอกสาร: {docNo}</span><span>วันที่พิมพ์: {fmt(nowISO())}</span></div>

      <div className="chdoc-hero">
        <div><small>ช่องผู้ป่วย</small><div className="name">{label}</div></div>
        <div className="chdoc-stats">
          <div><b>{list.length}</b><span>รวม (ราย)</span></div>
          <div><b>{nWait}</b><span>จอง Admit</span></div>
          <div><b>{nIn}</b><span>รับเข้าวอร์ดแล้ว</span></div>
        </div>
      </div>

      <table className="chdoc-table">
        <colgroup>
          <col style={{ width: '8mm' }} /><col style={{ width: '35mm' }} /><col style={{ width: '22mm' }} /><col style={{ width: '20mm' }} /><col style={{ width: '20mm' }} />
          <col /><col style={{ width: '36mm' }} /><col style={{ width: '25mm' }} /><col style={{ width: '25mm' }} /><col style={{ width: '26mm' }} />
        </colgroup>
        <thead><tr>
          <th className="c">#</th><th>ชื่อ - นามสกุล</th><th>HN</th><th>แหล่งที่มา</th><th>จอง Admit</th>
          <th>Diagnosis (Dx)</th><th>หมายเหตุ</th><th>วัน / เวลา</th><th>สถานะ</th><th>ผู้บันทึก</th>
        </tr></thead>
        <tbody>{rows}</tbody>
      </table>
      <div className="chdoc-note">แสดงเฉพาะผู้ป่วยที่ยังดำเนินการ (ไม่รวมจำหน่ายแล้ว / ย้ายวอร์ดแล้ว / ยกเลิกการจอง) · รายการจอง Admit หายเองเมื่อครบ 24 ชม. · ข้อมูลลบอัตโนมัติเมื่อครบ 7 วัน</div>

      <div className="doc-sign">
        <div className="doc-sign-box"><div className="line"></div><div>( {userName || '..............................................'} )</div><div className="role">ผู้พิมพ์ / ผู้ส่งเวร</div><div>วันที่ ........ / ........ / ............</div></div>
        <div className="doc-sign-box"><div className="line"></div><div>( .............................................. )</div><div className="role">ผู้รับเวร</div><div>วันที่ ........ / ........ / ............</div></div>
      </div>
      <footer className="doc-foot">
        <span>พิมพ์โดย {userName || '-'} · Inpatient Census Ward 428 &amp; 430</span>
        <span className="conf">เอกสารภายใน · ข้อมูลผู้ป่วยเป็นความลับ</span>
      </footer>
    </article>
  );
}

/* ---------- หน้าต่างตัวอย่างก่อนพิมพ์ ---------- */
export default function PrintPreview({ print, patients, active, userName, onClose }){
  const land = print.type === 'channel';
  const [zoom, setZoom] = useState(null);
  const [scale, setScale] = useState(1);
  const stageRef = useRef(null);
  const pageRef = useRef(null);

  /* สแนปช็อตข้อมูลตอนเปิด เพื่อไม่ให้เอกสารเปลี่ยนระหว่างพิมพ์ */
  const [snapshot] = useState(() => {
    if (print.type === 'patient') return { p: patients.find(x => x.id === print.id) };
    const rank = k => CHANNEL_ORDER.indexOf(k);
    const list = active
      .filter(p => print.key === 'all' || p.category === print.key)
      .sort((a, b) => (rank(a.category) - rank(b.category)) || (new Date(a.admitAt) - new Date(b.admitAt)));
    return { list };
  });

  const fit = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const avail = stage.clientWidth - (window.innerWidth <= 680 ? 16 : 48);
    const sheetW = land ? 297 * MM_TO_PX : A4_W_PX;
    const f = Math.max(0.3, Math.min(1, avail / sheetW));
    setScale(zoom ?? f);
  }, [land, zoom]);

  useLayoutEffect(() => { fit(); }, [fit]);

  useEffect(() => {
    pageRef.current?.style.setProperty('--pp-scale', scale.toFixed(3));
  }, [scale]);

  /* @page ตามแนวกระดาษ + body.pp-open */
  useEffect(() => {
    document.body.classList.add('pp-open');
    const s = document.createElement('style');
    s.id = 'ppPageStyle';
    s.textContent = land ? '@page{size:A4 landscape;margin:11mm 11mm 12mm}' : '@page{size:A4 portrait;margin:0}';
    document.head.appendChild(s);
    return () => {
      document.body.classList.remove('pp-open');
      s.remove();
    };
  }, [land]);

  const doPrint = useCallback(() => { setTimeout(() => window.print(), 60); }, []);

  useEffect(() => {
    const onResize = () => { if (zoom == null) fit(); };
    const onKey = e => {
      if (e.key === 'Escape') { e.preventDefault(); onClose(!land); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') { e.preventDefault(); doPrint(); }
    };
    window.addEventListener('resize', onResize);
    document.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('resize', onResize); document.removeEventListener('keydown', onKey); };
  }, [zoom, fit, onClose, land, doPrint]);

  const ppZoom = d => setZoom(Math.max(0.3, Math.min(2, Math.round((scale + d) * 10) / 10)));

  if (print.type === 'patient' && !snapshot.p) return null;
  const title = land ? (print.key === 'all' ? 'ทุกช่อง' : cats[print.key].label) : `HN ${snapshot.p.hn}`;

  return (
    <div className="pp-overlay" role="dialog" aria-modal="true" aria-label="ตัวอย่างก่อนพิมพ์">
      <div className="pp-toolbar">
        <div className="pp-tb-left">
          <button type="button" className="pp-btn" onClick={() => onClose(!land)} title={land ? 'ปิด (Esc)' : 'กลับไปหน้ารายละเอียด (Esc)'}><IconBack /><span className="txt">กลับ</span></button>
          <div className="pp-tb-title">
            <b>ตัวอย่างก่อนพิมพ์ · {title}</b>
            <small>{land ? `กระดาษ A4 แนวนอน · ${snapshot.list.length} ราย` : 'กระดาษ A4 แนวตั้ง · 1 หน้า'}</small>
          </div>
        </div>
        <div className="pp-tb-mid">
          <button type="button" className="pp-btn icon-only" onClick={() => ppZoom(-0.1)} aria-label="ย่อ" title="ย่อ">−</button>
          <span className="pp-zoom-label">{Math.round(scale * 100)}%</span>
          <button type="button" className="pp-btn icon-only" onClick={() => ppZoom(0.1)} aria-label="ขยาย" title="ขยาย">+</button>
          <button type="button" className="pp-btn" onClick={() => setZoom(null)} title="พอดีหน้าจอ"><span>พอดีจอ</span></button>
        </div>
        <div className="pp-tb-right">
          <button type="button" className="pp-btn pp-btn-print" onClick={doPrint} autoFocus><IconPrinter /><span className="txt">พิมพ์เอกสาร</span></button>
        </div>
      </div>
      <div className="pp-stage" ref={stageRef}>
        {land
          ? <ChannelDoc k={print.key} list={snapshot.list} userName={userName} pageRef={pageRef} />
          : <PatientDoc p={snapshot.p} userName={userName} pageRef={pageRef} />}
      </div>
      <div className="pp-hint">เลือกเครื่องพิมพ์ หรือ “บันทึกเป็น PDF” ในหน้าต่างถัดไป</div>
    </div>
  );
}
