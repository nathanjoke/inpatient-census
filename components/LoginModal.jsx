'use client';

import { useRef, useState } from 'react';
import { IconAlertCircle, IconArrow, IconEye, IconMoon, IconSun, StickerHeart, StickerPulse, StickerSmile } from './Icons';

export default function LoginModal({ closing, theme, onToggleTheme, onLogin, configured, ready }){
  const [role, setRole] = useState('428');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState(configured ? '' : 'ยังไม่ได้ตั้งค่า Supabase — กรุณาใส่ NEXT_PUBLIC_SUPABASE_URL และ NEXT_PUBLIC_SUPABASE_ANON_KEY');
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(0);
  const cardRef = useRef(null);
  const isDark = theme === 'dark';

  const onUser = (v) => {
    setUsername(v);
    const t = v.trim();
    if (t === '428' || t === '430') setRole(t);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    const err = await onLogin(username, password);
    setBusy(false);
    if (err) {
      setError(err);
      setShake(s => s + 1);
    } else {
      setError('');
    }
  };

  return (
    <div id="loginScreen" className={`login-overlay ${closing ? 'is-closing' : ''}`} role="dialog" aria-modal="true" aria-labelledby="loginModalTitle">
      <div className={`login-popup ${shake ? 'shake' : ''}`} key={shake} id="loginPopupCard" ref={cardRef}>
        <div className="sticker sticker-float-popup"><StickerHeart /><span>Ward Care</span></div>
        <div className="sticker sticker-float-popup-left"><StickerPulse /><span>24/7 Census</span></div>
        <div className="sticker sticker-float-popup-bottom"><StickerSmile /><span>Friendly Ward</span></div>
        <div className="login-popup-inner">
          <div className="login-popup-header">
            <div className="popup-brand">
              <div className="popup-badge"><span className="logo-mark" role="img" aria-label="โลโก้โรงพยาบาลหาดใหญ่"></span></div>
              <div>
                <div className="popup-brand-title">INPATIENT CENSUS</div>
                <span className="popup-brand-sub">MEDICAL MALE WARD 428 &amp; 430</span>
              </div>
            </div>
            <div className="popup-header-right">
              <button type="button" className="popup-status" onClick={onToggleTheme} aria-label="สลับโหมดมืดหรือโหมดสว่าง" title="สลับโหมดมืด/สว่าง" style={{ cursor: 'pointer' }}>
                <span>{isDark ? <IconSun /> : <IconMoon />}</span>
                <span>{isDark ? 'โหมดสว่าง' : 'โหมดมืด'}</span>
              </button>
              <div className="popup-status">
                <span className="popup-status-dot"></span>
                <span>Secure Portal</span>
              </div>
            </div>
          </div>

          <div className="login-popup-body">
            <div className="eyebrow">AUTHENTICATION</div>
            <h2 id="loginModalTitle">เข้าสู่ระบบปฏิบัติงาน</h2>
            <p className="sub">ลงชื่อเข้าใช้เพื่อจัดการหรือติดตามสถานะผู้ป่วยในวอร์ด</p>

            {error && (
              <div id="loginError" className="inline-alert" role="alert">
                <IconAlertCircle />
                <span>{error}</span>
              </div>
            )}

            <form id="loginForm" noValidate onSubmit={submit}>
              <div className="field">
                <label htmlFor="roleChoice">หน่วยงาน / สิทธิ์การใช้งาน</label>
                <select id="roleChoice" value={role} onChange={e => setRole(e.target.value)}>
                  <option value="428">Ward 428 · Administrator (บันทึกและจัดการข้อมูล)</option>
                  <option value="430">Ward 430 · Viewer (ติดตามและดูข้อมูลอย่างเดียว)</option>
                </select>
              </div>

              <div className="field">
                <label htmlFor="username">ชื่อผู้ใช้งาน (Username)</label>
                <input id="username" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false}
                  placeholder="ระบุชื่อผู้ใช้งาน เช่น 428 หรือ 430" required
                  value={username} onChange={e => onUser(e.target.value)} />
              </div>

              <div className="field">
                <label htmlFor="password">รหัสผ่าน (Password)</label>
                <div className="input-wrap">
                  <input id="password" type={showPw ? 'text' : 'password'} autoComplete="current-password" autoCapitalize="none"
                    autoCorrect="off" spellCheck={false} placeholder="ระบุรหัสผ่าน" required style={{ paddingRight: 42 }}
                    value={password} onChange={e => setPassword(e.target.value)} />
                  <button type="button" className="pw-toggle" onClick={() => setShowPw(s => !s)} aria-label="แสดงหรือซ่อนรหัสผ่าน" title="แสดง/ซ่อนรหัสผ่าน">
                    <IconEye open={showPw} />
                  </button>
                </div>
              </div>

              <button className="btn btn-primary full" type="submit" style={{ marginTop: 4, padding: 12 }} disabled={busy || !ready}>
                <span>{busy ? 'กำลังตรวจสอบ...' : 'เข้าสู่ระบบ'}</span>
                <IconArrow />
              </button>
            </form>

            <div className="demo-box">
              <p className="demo-note">ข้อมูลจัดเก็บบนฐานข้อมูลออนไลน์ (Supabase)</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
