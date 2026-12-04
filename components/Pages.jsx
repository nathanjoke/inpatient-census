'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  CHANNEL_ORDER, cats, fmt, nowISO, remainingMs, isBookingCountdown, formatBookingCountdown,
  formatRemaining, SOON_MS, catPillClass, statusPillClass
} from '@/lib/census';
import {
  CAT_ICONS, STICKER_TAGS, BAND_ICONS, IconPlus, IconBack, IconHistory, IconPrinter, IconDownload,
  IconArrow, IconInfo, StickerHeart
} from './Icons';

/* ---------- ส่วนประกอบร่วม ---------- */
function PageHead({ title, desc, children }){
  return (
    <div className="page-head">
      <div><h1>{title}</h1><p>{desc}</p></div>
      <div className="head-actions">{children}</div>
    </div>
  );
}

function useNow(ms){
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

/* ป้ายนับถอยหลัง: การจองนับ 24 ชม. แบบวินาที, รายการอื่นแสดงเวลาก่อนลบ 7 วัน */
export function TtlBadge({ p }){
  const now = useNow(1000);
  const rem = remainingMs(p, now);
  const soon = rem > 0 && rem <= SOON_MS;
  if (isBookingCountdown(p)) {
    return <span className={`ttl-badge booking ${soon ? 'expiring' : ''}`} title="รายการจองจะหายไปเองเมื่อครบ 24 ชม. หากยังไม่เปลี่ยนสถานะ">⏳ {formatBookingCountdown(rem)}</span>;
  }
  return <span className={`ttl-badge ${soon ? 'expiring' : ''}`}>{formatRemaining(rem)}</span>;
}

const PALETTES = [['#18a26a', '#0b5a3a'], ['#2a9fb0', '#136377'], ['#5b6ee1', '#3a47a8'], ['#e0873a', '#a85a14'], ['#c0558f', '#82305f'], ['#3f8fd6', '#25609a']];

function rowStateClass(text){
  return text.includes('รับเข้าวอร์ดแล้ว') ? 'st-in' : text.includes('จอง Admit') ? 'st-wait' : 'st-other';
}

function NameCell({ first, last }){
  const name = `${first || ''} ${last || ''}`;
  const ch = Array.from(name.trim().replace(/^(นาย|นางสาว|นาง|ด\.ช\.|ด\.ญ\.)/, '').trim())[0] || '•';
  let h = 0; for (const c of name.trim()) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const pal = PALETTES[h % PALETTES.length];
  return (
    <div className="pt-name">
      <span className="pt-avatar" style={{ '--av1': pal[0], '--av2': pal[1] }}>{ch}</span>
      <strong>{first} {last}</strong>
    </div>
  );
}

function CensusBand({ active, nowMs }){
  const wait = active.filter(p => p.status === 'จอง Admit').length;
  const inWard = active.filter(p => p.status === 'รับเข้าวอร์ดแล้ว').length;
  const soon = active.filter(p => { const r = remainingMs(p, nowMs); return r > 0 && r <= SOON_MS; }).length;
  const d = new Date(nowMs);
  const day = d.toLocaleDateString('th-TH', { weekday: 'long' });
  const full = d.toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' });
  const Tile = ({ cls = '', icon, num, label }) => (
    <div className={`band-tile ${cls}`}>
      <div className="band-ico">{icon}</div>
      <div><div className="band-num">{num}<small>ราย</small></div><div className="band-label">{label}</div></div>
    </div>
  );
  return (
    <section className="census-band" aria-label="สรุปยอดผู้ป่วยวันนี้">
      <div className="band-date"><span className="band-day">{day}</span><span className="band-full">{full}</span><span className="band-live">ข้อมูลล่าสุดจากฐานข้อมูล</span></div>
      <Tile icon={BAND_ICONS.users} num={active.length} label="ผู้ป่วยที่ยังดำเนินการ" />
      <Tile cls="t-wait" icon={BAND_ICONS.clock} num={wait} label="จอง Admit" />
      <Tile cls="t-in" icon={BAND_ICONS.check} num={inWard} label="รับเข้าวอร์ดแล้ว" />
      <Tile cls={`t-soon ${soon ? '' : 'is-zero'}`} icon={BAND_ICONS.alert} num={soon} label="ใกล้ลบอัตโนมัติ (≤ 3 ชม.)" />
    </section>
  );
}

/* ---------- หน้าแรก 3 ช่อง ---------- */
export function HomePage({ ctx }){
  const { active, isAdmin, user, nowMs } = ctx;
  const count = c => active.filter(p => p.category === c).length;
  return (
    <>
      <CensusBand active={active} nowMs={nowMs} />
      <PageHead
        title="เลือกประเภทผู้ป่วย (Inpatient Census)"
        desc="คลิกเลือก 1 ใน 3 ช่องประเภทผู้ป่วยเพื่อดูรายชื่อ ติดตามสถานะ หรือจัดการข้อมูล Admit ในแต่ละช่อง · สามารถพิมพ์/ปริ้นข้อมูลผู้ป่วยได้ทีละช่อง"
      >
        {isAdmin
          ? <button className="btn btn-primary" onClick={() => ctx.openForm()}><IconPlus /><span>เพิ่มผู้ป่วยใหม่</span></button>
          : <span className="pill blue">VIEW ONLY · WARD 430</span>}
      </PageHead>
      {user && !isAdmin && (
        <div className="access-banner"><IconInfo /><span>คุณกำลังใช้งานในสิทธิ์ <b>Ward 430 (Viewer)</b> · เลือกช่องประเภทผู้ป่วยด้านล่างเพื่อตรวจสอบรายชื่อและสถานะ</span></div>
      )}
      <div className="channels-grid">
        {CHANNEL_ORDER.map(k => {
          const c = cats[k];
          const Icon = CAT_ICONS[k];
          const print = e => { e.stopPropagation(); ctx.openChannelPrint(k); };
          return (
            <button type="button" key={k} className={`channel-card ch-${k}`} onClick={() => ctx.goCategory(k)}>
              <div>
                <div className="channel-top">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                    <span className="channel-num"><span className="channel-emoji">{c.emoji}</span> ช่องที่ {c.num}</span>
                    <span className="sticker channel-sticker">{STICKER_TAGS[k]}</span>
                  </div>
                  <div className="channel-icon"><Icon /></div>
                </div>
                <div className="channel-body">
                  <h2>{c.label}</h2>
                  <p>{c.desc}</p>
                  <div className="channel-subtags">{c.tag}</div>
                </div>
              </div>
              <div className="channel-footer">
                <div className="channel-metric">
                  <small>ผู้ป่วยที่ยังดำเนินการ</small>
                  <strong>{count(k)}</strong><span>ราย</span>
                </div>
                <span className="channel-cta"><span>เปิดดูรายการ</span><IconArrow /></span>
              </div>
              <span
                className="channel-print" role="button" tabIndex={0} title="พิมพ์รายชื่อผู้ป่วยของช่องนี้"
                onClick={print}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); print(e); } }}
              >
                <IconPrinter /><span>พิมพ์รายชื่อช่องนี้</span><em>{count(k)} ราย</em>
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}

/* ---------- หน้ารายชื่อผู้ป่วย ---------- */
function PatientTable({ list, ctx }){
  if (!list.length) return <div className="empty">{ctx.loading ? 'กำลังโหลดข้อมูล...' : 'ไม่พบข้อมูลผู้ป่วยที่ตรงกับเงื่อนไข'}</div>;
  return (
    <div className="table-wrap"><table>
      <thead>
        <tr>
          <th>ชื่อ - นามสกุล</th><th>HN</th><th>ประเภท</th><th>แหล่งที่มา</th><th>จอง Admit</th>
          <th>Diagnosis (Dx)</th><th>วัน / เวลา</th><th>สถานะ</th><th>ผู้บันทึก</th><th>จัดการ</th>
        </tr>
      </thead>
      <tbody>
        {list.map(p => (
          <tr key={p.id} className={rowStateClass(p.status)}>
            <td><NameCell first={p.firstName} last={p.lastName} /></td>
            <td><span className="pill">{p.hn}</span></td>
            <td><span className={`pill ${catPillClass(p.category)}`}>{cats[p.category]?.label || p.category}</span></td>
            <td>{p.fromWard}</td>
            <td><span className="pill">Ward {p.targetWard}</span></td>
            <td>
              <div className="dx">{p.dx}</div>
              {p.note ? <div className="note-line">หมายเหตุ: {p.note}</div> : null}
            </td>
            <td>{fmt(p.admitAt)}</td>
            <td>
              <div><span className={`pill ${statusPillClass(p.status)}`}>{p.status}</span></div>
              <TtlBadge p={p} />
            </td>
            <td>{p.nurse}</td>
            <td>
              <div className="actions">
                <button className="btn btn-light btn-small" onClick={() => ctx.viewPatient(p.id)}>ดูข้อมูล</button>
                {ctx.isAdmin && <button className="btn btn-ghost btn-small" onClick={() => ctx.openForm(p.id)}>แก้ไข</button>}
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table></div>
  );
}

function exportCSV(list, toast){
  const rows = [
    ['ชื่อ', 'นามสกุล', 'HN', 'ประเภท', 'แหล่งที่มา', 'จอง Admit Ward', 'Diagnosis', 'วันเวลา Admit', 'สถานะ', 'พยาบาลผู้บันทึก', 'เวลาลบอัตโนมัติ'],
    ...list.map(p => [
      p.firstName, p.lastName, p.hn, cats[p.category]?.label || p.category,
      p.fromWard, p.targetWard, p.dx, fmt(p.admitAt), p.status, p.nurse, fmt(p.expiresAt)
    ])
  ];
  const csv = '﻿' + rows.map(r => r.map(x => '"' + String(x ?? '').replace(/"/g, '""') + '"').join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'inpatient-census-428-430-' + new Date().toISOString().slice(0, 10) + '.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast('ส่งออกไฟล์ CSV เรียบร้อยแล้ว');
}

export function PatientsPage({ ctx }){
  const { patients, active, cat, isAdmin, nowMs } = ctx;
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [ward, setWard] = useState('');

  const list = useMemo(() => {
    const qq = q.trim().toLowerCase();
    return patients
      .filter(p => cat === 'all' || p.category === cat)
      .filter(p => {
        const matchText = !qq || `${p.firstName} ${p.lastName} ${p.hn} ${p.dx} ${p.fromWard}`.toLowerCase().includes(qq);
        return matchText && (!status || p.status === status) && (!ward || p.targetWard === ward);
      });
  }, [patients, cat, q, status, ward]);

  const title = cat === 'all' ? 'รายชื่อผู้ป่วยทั้งหมด' : cats[cat].label;
  const subtitle = cat === 'all' ? 'แสดงรายการผู้ป่วยจากทั้ง 3 ช่องในระบบ' : cats[cat].desc;

  return (
    <>
      <CensusBand active={active} nowMs={nowMs} />
      <PageHead title={title} desc={subtitle}>
        <span className="sticker sticker-cute-pink"><StickerHeart /><span>Care Mode</span></span>
        <button className="btn btn-ghost" onClick={ctx.goHome}><IconBack /><span>กลับหน้าหลัก (3 ช่อง)</span></button>
        <button className="btn btn-ghost" onClick={() => ctx.goPage('audit')}><IconHistory /><span>ประวัติการบันทึก</span></button>
        <button className="btn btn-ghost" onClick={() => ctx.openChannelPrint(cat)} title="พิมพ์รายชื่อผู้ป่วยที่ยังดำเนินการ">
          <IconPrinter /><span>{cat === 'all' ? 'พิมพ์ทุกช่อง' : 'พิมพ์ช่องนี้'}</span>
        </button>
        {isAdmin && <button className="btn btn-primary" onClick={() => ctx.openForm()}><IconPlus /><span>เพิ่มผู้ป่วยใหม่</span></button>}
      </PageHead>

      <div className="view-nav-bar">
        <div className="cat-tabs">
          {CHANNEL_ORDER.map(k => (
            <button type="button" key={k} className={`cat-tab ${cat === k ? 'active' : ''}`} onClick={() => ctx.goCategory(k)}>
              <span>{cats[k].label}</span>
              <span className="cat-tab-count">{active.filter(p => p.category === k).length}</span>
            </button>
          ))}
          <button type="button" className={`cat-tab ${cat === 'all' ? 'active' : ''}`} onClick={() => ctx.goCategory('all')}>
            <span>ทั้งหมด</span>
            <span className="cat-tab-count">{active.length}</span>
          </button>
        </div>
        <div className="auto-expire-note">
          <IconHistory />
          <span>จอง Admit นับถอยหลัง 24 ชม. · ข้อมูลผู้ป่วยลบอัตโนมัติเมื่อครบ 7 วัน</span>
        </div>
      </div>

      <div className="panel">
        <div className="toolbar">
          <input className="search" placeholder="ค้นหาชื่อ, นามสกุล, HN หรือ Diagnosis..." value={q} onChange={e => setQ(e.target.value)} />
          <select value={status} onChange={e => setStatus(e.target.value)}>
            <option value="">ทุกสถานะ</option>
            <option value="จอง Admit">จอง Admit</option>
            <option value="รับเข้าวอร์ดแล้ว">รับเข้าวอร์ดแล้ว</option>
            <option value="จำหน่ายแล้ว">จำหน่ายแล้ว</option>
            <option value="ย้ายวอร์ดแล้ว">ย้ายวอร์ดแล้ว</option>
            <option value="ยกเลิกการจอง">ยกเลิกการจอง</option>
          </select>
          <select value={ward} onChange={e => setWard(e.target.value)}>
            <option value="">ทุกวอร์ดปลายทาง</option>
            <option value="428">Ward 428</option>
            <option value="430">Ward 430</option>
          </select>
          <button className="btn btn-ghost btn-small" onClick={() => exportCSV(list, ctx.toast)}><IconDownload /><span>ส่งออก CSV</span></button>
        </div>
        <PatientTable list={list} ctx={ctx} />
      </div>
    </>
  );
}

/* ---------- หน้าประวัติการบันทึก ---------- */
export function AuditPage({ ctx }){
  const { audit, user } = ctx;
  const [q, setQ] = useState('');
  const items = useMemo(() => {
    const qq = q.trim().toLowerCase();
    if (!qq) return audit;
    return audit.filter(x => `${x.actor} ${x.patient} ${x.action} ${x.detail} ${x.ward}`.toLowerCase().includes(qq));
  }, [audit, q]);

  const printPDF = () => {
    ctx.toast('กำลังเปิดหน้าต่างพิมพ์ / บันทึกเป็น PDF (เลือก Save as PDF ได้ทันที)');
    setTimeout(() => window.print(), 120);
  };

  return (
    <>
      <PageHead
        title="ประวัติการบันทึก (Audit Log)"
        desc="ตรวจสอบผู้ดำเนินการ วันเวลา และรายละเอียดการแก้ไขข้อมูลในระบบ (เก็บรักษาครบ 7 วันก่อนลบอัตโนมัติ)"
      >
        <button className="btn btn-primary" onClick={printPDF}><IconDownload /><span>พิมพ์ / บันทึก PDF</span></button>
        <button className="btn btn-ghost" onClick={ctx.goHome}><IconBack /><span>กลับหน้าหลัก (3 ช่อง)</span></button>
        <button className="btn btn-light" onClick={() => ctx.goCategory('all')}>ดูรายชื่อผู้ป่วยทั้งหมด</button>
      </PageHead>
      <div className="panel">
        <div className="print-only-header">
          <h2>รายงานประวัติการบันทึก (Audit Log) — Inpatient Census Ward 428 &amp; 430</h2>
          <p>พิมพ์เมื่อ: {fmt(nowISO())} · นโยบายเก็บรักษาประวัติย้อนหลัง: 7 วัน · ผู้พิมพ์: {user?.name || '-'}</p>
        </div>
        <div className="toolbar">
          <input className="search" value={q} onChange={e => setQ(e.target.value)} placeholder="ค้นหาชื่อผู้บันทึก, HN หรือรายการดำเนินการ..." />
          <span className="pill blue">เก็บรักษาประวัติ 7 วัน</span>
        </div>
        {!items.length ? <div className="empty">ไม่พบประวัติการบันทึก</div> : (
          <div className="table-wrap"><table>
            <thead>
              <tr><th>วัน / เวลา</th><th>รายการดำเนินการ</th><th>ข้อมูลผู้ป่วย</th><th>รายละเอียด</th><th>ผู้บันทึก</th><th>วอร์ด</th></tr>
            </thead>
            <tbody>
              {items.map(a => (
                <tr key={a.id} className={rowStateClass(`${a.action} ${a.detail}`)}>
                  <td style={{ whiteSpace: 'nowrap' }}>{fmt(a.at)}</td>
                  <td><strong>{a.action}</strong></td>
                  <td>{a.patient}</td>
                  <td>{a.detail}</td>
                  <td>{a.actor}</td>
                  <td><span className="pill">Ward {a.ward}</span></td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </div>
    </>
  );
}
