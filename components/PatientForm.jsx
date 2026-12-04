'use client';

import { useRef, useState } from 'react';
import { CHANNEL_ORDER, cats, FROM_WARDS, FROM_WARD_OTHER, STATUSES, toLocal, nowISO } from '@/lib/census';
import { IconClose, IconInfo } from './Icons';

export default function PatientForm({ patient: p, currentCat, userName, onClose, onSave }){
  const initialOther = !!p && !FROM_WARDS.includes(p.fromWard);
  const [fromWard, setFromWard] = useState(p ? (initialOther ? FROM_WARD_OTHER : p.fromWard) : FROM_WARDS[0]);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const otherRef = useRef(null);
  const isOther = fromWard === FROM_WARD_OTHER;

  const defaultCat = p ? p.category : (currentCat !== 'all' ? currentCat : CHANNEL_ORDER[0]);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const v = Object.fromEntries(new FormData(e.target).entries());

    if (v.fromWard === FROM_WARD_OTHER) {
      v.fromWard = String(v.fromWardOther || '').trim();
      if (!v.fromWard) {
        setError(<span>กรุณาพิมพ์ชื่อวอร์ด / แหล่งที่มา เมื่อเลือก “อื่นๆ”</span>);
        return;
      }
    }
    delete v.fromWardOther;
    const admitDate = new Date(v.admitAt);
    v.admitAt = isNaN(admitDate.getTime()) ? nowISO() : admitDate.toISOString();
    ['firstName', 'lastName', 'hn', 'dx', 'nurse', 'note'].forEach(k => { v[k] = String(v[k] || '').trim(); });

    setBusy(true);
    const res = await onSave(p?.id || null, v);
    setBusy(false);
    if (res && res.dupHn) {
      setError(<span>พบ HN <b>{res.dupHn}</b> อยู่ในรายการที่ยังดำเนินการอยู่แล้ว กรุณาตรวจสอบก่อนบันทึก</span>);
    } else if (res) {
      setError(<span>{res}</span>);
    }
  };

  return (
    <div className="modal-backdrop" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true">
        <div className="modal-head">
          <div>
            <h2>{p ? 'แก้ไขข้อมูลผู้ป่วย' : 'เพิ่มรายการจอง Admit ใหม่'}</h2>
            <div className="muted">กรุณาตรวจสอบความถูกต้องของ HN และหอผู้ป่วยปลายทางก่อนบันทึก</div>
          </div>
          <button type="button" className="close" onClick={onClose} aria-label="ปิดหน้าต่าง"><IconClose /></button>
        </div>
        {error && <div className="inline-alert"><IconInfo />{error}</div>}
        <form onSubmit={submit}>
          <div className="form-grid">
            <div className="field"><label>ชื่อ *</label><input name="firstName" required defaultValue={p?.firstName || ''} /></div>
            <div className="field"><label>นามสกุล *</label><input name="lastName" required defaultValue={p?.lastName || ''} /></div>
            <div className="field"><label>HN *</label><input name="hn" required defaultValue={p?.hn || ''} /></div>
            <div className="field"><label>ประเภทผู้ป่วย *</label>
              <select name="category" defaultValue={defaultCat}>
                {CHANNEL_ORDER.map(k => <option key={k} value={k}>{cats[k].label}</option>)}
              </select>
            </div>
            <div className="field"><label>มาจากวอร์ด / แหล่งที่มา *</label>
              <select name="fromWard" required value={fromWard} onChange={e => {
                setFromWard(e.target.value);
                if (e.target.value === FROM_WARD_OTHER) setTimeout(() => otherRef.current?.focus(), 0);
              }}>
                {FROM_WARDS.map(x => <option key={x} value={x}>{x}</option>)}
                <option value={FROM_WARD_OTHER}>อื่นๆ (พิมพ์เพิ่ม)</option>
              </select>
              <input
                ref={otherRef} name="fromWardOther" className={isOther ? '' : 'hidden'} required={isOther}
                placeholder="พิมพ์ชื่อวอร์ด / แหล่งที่มา" maxLength={60} autoComplete="off"
                defaultValue={initialOther ? p.fromWard || '' : ''} style={{ marginTop: 8 }}
              />
            </div>
            <div className="field"><label>วอร์ดที่จอง Admit *</label>
              <select name="targetWard" defaultValue={p?.targetWard === '430' ? '430' : '428'}>
                <option value="428">Ward 428</option>
                <option value="430">Ward 430</option>
              </select>
            </div>
            <div className="field span2"><label>Diagnosis (Dx) *</label><textarea name="dx" required placeholder="ระบุการวินิจฉัยโรค" defaultValue={p?.dx || ''} /></div>
            <div className="field"><label>วันที่ / เวลา Admit *</label><input name="admitAt" type="datetime-local" required defaultValue={toLocal(p?.admitAt || nowISO())} /></div>
            <div className="field"><label>สถานะ *</label>
              <select name="status" defaultValue={p?.status || 'จอง Admit'}>
                {STATUSES.map(x => <option key={x} value={x}>{x}</option>)}
              </select>
            </div>
            <div className="field span2"><label>ชื่อ - นามสกุลพยาบาลผู้บันทึก *</label><input name="nurse" required defaultValue={p?.nurse || userName} /></div>
            <div className="field span2"><label>หมายเหตุ / แผนการดูแล (ถ้ามี)</label><textarea name="note" placeholder="ระบุอุปกรณ์ที่ต้องเตรียม หรือข้อควรระวังเพิ่มเติม" defaultValue={p?.note || ''} /></div>
          </div>
          <div className="muted" style={{ marginTop: 4 }}>สถานะ “จอง Admit” จะนับถอยหลัง 24 ชม. และหายไปเองหากยังไม่เปลี่ยนสถานะ · ข้อมูลทุกรายการลบอัตโนมัติเมื่อครบ 7 วันนับจากวันที่เพิ่ม</div>
          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>ยกเลิก</button>
            <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'กำลังบันทึก...' : 'บันทึกข้อมูล'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
