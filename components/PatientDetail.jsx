'use client';

import { cats, fmt, isBookingCountdown } from '@/lib/census';
import { IconClose, IconPrinter } from './Icons';
import { TtlBadge } from './Pages';

export default function PatientDetail({ p, isAdmin, onClose, onEdit, onPrint }){
  const booking = isBookingCountdown(p);
  const fields = [
    ['ชื่อ - นามสกุล', `${p.firstName} ${p.lastName}`],
    ['Hospital Number (HN)', p.hn],
    ['ประเภทผู้ป่วย', cats[p.category]?.label || p.category],
    ['มาจากวอร์ด / แหล่งที่มา', p.fromWard],
    ['วอร์ดที่จอง Admit', `Ward ${p.targetWard}`],
    ['สถานะปัจจุบัน', p.status],
    ['Diagnosis (Dx)', p.dx, true],
    ['วัน / เวลา Admit', fmt(p.admitAt)],
    ['พยาบาลผู้บันทึก', p.nurse],
    [booking ? 'หมดเวลาจอง (ครบ 24 ชม.)' : 'เวลาลบอัตโนมัติ (ครบ 7 วัน)', fmt(p.expiresAt), false, true],
    ['หมายเหตุ / แผนการดูแล', p.note || '-', true],
    ['บันทึกครั้งแรกโดย', p.createdBy || '-'],
    ['แก้ไขข้อมูลล่าสุด', fmt(p.updatedAt)]
  ];

  return (
    <div className="modal-backdrop" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true">
        <div className="modal-head">
          <div>
            <h2>รายละเอียดข้อมูลผู้ป่วย</h2>
            <div className="muted">Patient Record · HN {p.hn}</div>
          </div>
          <button type="button" className="close" onClick={onClose} aria-label="ปิดหน้าต่าง"><IconClose /></button>
        </div>
        <div className="detail-grid">
          {fields.map(([k, v, full, ttl]) => (
            <div key={k} className={`detail-item ${full ? 'full-row' : ''}`}>
              <small>{k}</small>
              <strong>{v}</strong>
              {ttl && <div><TtlBadge p={p} /></div>}
            </div>
          ))}
        </div>
        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>ปิดหน้าต่าง</button>
          <button type="button" className="btn btn-light" onClick={onPrint}><IconPrinter /><span>พิมพ์</span></button>
          {isAdmin && <button type="button" className="btn btn-primary" onClick={onEdit}>แก้ไขข้อมูล</button>}
        </div>
      </div>
    </div>
  );
}
