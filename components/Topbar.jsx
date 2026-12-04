'use client';

import { useEffect, useState } from 'react';
import { IconClock, IconLogout, IconMoon, IconSun } from './Icons';

function Clock(){
  const [t, setT] = useState('--:--');
  useEffect(() => {
    const upd = () => setT(new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    upd();
    const id = setInterval(upd, 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="clock-chip" id="liveClock">
      <IconClock />
      <span id="clockText">{t}</span>
    </div>
  );
}

export default function Topbar({ user, theme, onToggleTheme, onLogout, onHome }){
  const ward = user?.ward || '428';
  const isDark = theme === 'dark';
  return (
    <header className="topbar">
      <div className="topbrand" onClick={onHome} title="กลับหน้าหลัก 3 ช่อง">
        <div className="topbrand-icon"><span className="logo-mark" role="img" aria-label="โลโก้โรงพยาบาลหาดใหญ่"></span></div>
        <div className="topbrand-text">
          <span className="topbrand-org">โรงพยาบาลหาดใหญ่</span>
          <span className="topbrand-title">ยอดผู้ป่วยรับเข้าในวอร์ดอายุรกรรมชาย 428 และ 430</span>
        </div>
      </div>

      <div className="top-actions">
        <Clock />
        <div className="user-chip">
          <div className="avatar">{ward}</div>
          <div className="user-meta">
            <b>{user?.name || 'ผู้ใช้งาน'}</b>
            <small>{user ? `WARD ${ward}${ward === '428' ? ' · ADMINISTRATOR' : ' · VIEW ONLY'}` : 'WARD 428'}</small>
          </div>
        </div>
        <button className="btn btn-ghost btn-small" onClick={onToggleTheme} aria-label="สลับโหมดมืดหรือโหมดสว่าง" title="สลับโหมดมืด/สว่าง">
          <span>{isDark ? <IconSun /> : <IconMoon />}</span>
          <span>{isDark ? 'โหมดสว่าง' : 'โหมดมืด'}</span>
        </button>
        <button className="btn btn-ghost btn-small" onClick={onLogout}>
          <IconLogout />
          <span>ออกจากระบบ</span>
        </button>
      </div>
    </header>
  );
}
