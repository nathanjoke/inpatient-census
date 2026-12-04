/* ค่าคงที่และฟังก์ชันช่วย — ยกมาจากไฟล์ HTML ต้นฉบับ */

export const BOOKING_TTL_MS = 24 * 60 * 60 * 1000;
export const RECORD_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const AUDIT_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;
export const SOON_MS = 3 * 3600000;

export const CHANNEL_ORDER = ['opd', 'tube', 'er'];
export const STATUSES = ['จอง Admit', 'รับเข้าวอร์ดแล้ว', 'จำหน่ายแล้ว', 'ย้ายวอร์ดแล้ว', 'ยกเลิกการจอง'];
export const INACTIVE = ['จำหน่ายแล้ว', 'ยกเลิกการจอง', 'ย้ายวอร์ดแล้ว'];

export const cats = {
  opd: {
    num: 1, emoji: '🏥', tag: '🔄 OPD · รับย้ายวอร์ด', label: 'OPD / รับย้าย',
    desc: 'ผู้ป่วยจากห้องตรวจโรค (OPD) หรือรับย้ายจากหอผู้ป่วยอื่น'
  },
  tube: {
    num: 2, emoji: '🫁', tag: '🩺 ETT · Ventilator', label: 'On Tube',
    desc: 'ผู้ป่วยใส่ท่อช่วยหายใจ (Endotracheal Tube / Ventilator)'
  },
  er: {
    num: 3, emoji: '🚑', tag: '💨 ER · O₂ · Room Air', label: 'ER / Oxygen / Room air',
    desc: 'ผู้ป่วยจากห้องฉุกเฉิน (ER) ทั้งกลุ่มได้รับออกซิเจนและ Room air'
  }
};

export const FROM_WARDS = [
  'ER', 'ICU neuro', 'ICUM', 'ICUN', 'MICU', 'MRCU', 'OPD', 'PICU', 'RCU',
  'กระดูกและข้อชาย', 'จิตเวชชุมชน', 'ศัลยกรรมชาย 1', 'ศัลยกรรมชาย 2', 'ศัลยกรรมบาดเจ็บ 530',
  'อายุรกรรมชาย 210', 'อายุรกรรมชาย 220', 'อายุรกรรมชาย 3', 'อายุรกรรมชาย 430', 'อายุรกรรมชาย 428'
];
export const FROM_WARD_OTHER = '__other__';

export function nowISO(){ return new Date().toISOString(); }

export function fmt(iso){
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' });
}

export function toLocal(iso){
  const d = new Date(iso);
  if (isNaN(d.getTime())) return new Date().toISOString().slice(0, 16);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function isActive(p){ return !INACTIVE.includes(p.status); }

export function expiresMs(p){
  const t = new Date(p.expiresAt).getTime();
  return Number.isNaN(t) ? Date.now() + RECORD_TTL_MS : t;
}

export function remainingMs(p, nowMs = Date.now()){ return expiresMs(p) - nowMs; }

/* การจองที่กำลังนับถอยหลัง 24 ชม. (และหมดก่อนกำหนด 7 วัน) */
export function isBookingCountdown(p){
  if (p.status !== 'จอง Admit' || !p.bookedAt) return false;
  const b = new Date(p.bookedAt).getTime() + BOOKING_TTL_MS;
  return Math.abs(b - expiresMs(p)) < 1000;
}

const pad = n => String(n).padStart(2, '0');

/* ข้อความนับถอยหลังของการจอง เช่น "หมดเวลาจองใน 23:41:05" */
export function formatBookingCountdown(ms){
  if (ms <= 0) return 'หมดเวลาจอง 24 ชม. แล้ว';
  const s = Math.floor(ms / 1000);
  return `หมดเวลาจองใน ${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
}

/* ข้อความเวลาก่อนลบข้อมูล (กติกา 7 วัน) */
export function formatRemaining(ms){
  if (ms <= 0) return 'ครบกำหนดลบแล้ว';
  const totalMins = Math.ceil(ms / 60000);
  const days = Math.floor(totalMins / 1440);
  const hrs = Math.floor((totalMins % 1440) / 60);
  const mins = totalMins % 60;
  if (days > 0) return `ลบอัตโนมัติใน ${days} วัน${hrs ? ` ${hrs} ชม.` : ''}`;
  if (hrs <= 0) return `ลบอัตโนมัติใน ${mins} นาที`;
  if (mins === 0) return `ลบอัตโนมัติใน ${hrs} ชม.`;
  return `ลบอัตโนมัติใน ${hrs} ชม. ${mins} นาที`;
}

export function ymd(d = new Date()){
  return d.getFullYear().toString() + pad(d.getMonth() + 1) + pad(d.getDate());
}

export function catPillClass(c){ return c === 'opd' ? 'teal' : c === 'tube' ? 'indigo' : 'blue'; }
export function statusPillClass(s){ return s === 'รับเข้าวอร์ดแล้ว' ? 'green' : s === 'จอง Admit' ? 'orange' : 'red'; }
