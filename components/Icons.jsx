/* ไอคอน SVG ชุดเดียวกับต้นฉบับ */
const I = ({ cls = 'icon', children }) => <svg className={cls} viewBox="0 0 24 24">{children}</svg>;

export const IconTube = () => <I cls="icon icon-lg"><path d="M12 2v8" /><path d="M8 6h8" /><path d="M7 14a5 5 0 0 1 10 0v5a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-5z" /></I>;
export const IconEr = () => <I cls="icon icon-lg"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12" /></I>;
export const IconOpd = () => <I cls="icon icon-lg"><polyline points="17 1 21 5 17 9" /><path d="M3 11V9a4 4 0 0 1 4-4h14" /><polyline points="7 23 3 19 7 15" /><path d="M21 13v2a4 4 0 0 1-4 4H3" /></I>;
export const IconPlus = () => <I cls="icon icon-sm"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></I>;
export const IconBack = () => <I cls="icon icon-sm"><line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" /></I>;
export const IconArrow = () => <I cls="icon icon-sm"><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></I>;
export const IconDownload = () => <I cls="icon icon-sm"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></I>;
export const IconHistory = () => <I cls="icon icon-sm"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></I>;
export const IconPrinter = () => <I cls="icon icon-sm"><polyline points="6 9 6 2 18 2 18 9" /><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><rect x="6" y="14" width="12" height="8" /></I>;
export const IconInfo = () => <I><circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" /></I>;
export const IconClose = () => <I><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></I>;
export const IconMoon = () => <I cls="icon icon-sm"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></I>;
export const IconSun = () => <I cls="icon icon-sm"><circle cx="12" cy="12" r="5" /><line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" /><line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" /><line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" /><line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" /></I>;
export const IconAlertCircle = () => <I cls="icon icon-sm"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></I>;
export const IconEye = ({ open }) => open
  ? <I><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" /><line x1="1" y1="1" x2="23" y2="23" /></I>
  : <I><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></I>;
export const IconLogout = () => <I cls="icon icon-sm"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></I>;
export const IconClock = () => <I cls="icon icon-sm"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></I>;

export const CAT_ICONS = { opd: IconOpd, tube: IconTube, er: IconEr };

/* ไอคอนในสติกเกอร์ (ไม่มี class icon) */
const S = ({ children }) => <svg viewBox="0 0 24 24">{children}</svg>;
export const StickerHeart = () => <S><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" /></S>;
export const StickerPulse = () => <S><path d="M22 12h-4l-3 9L9 3l-3 9H2" /></S>;
export const StickerSmile = () => <S><circle cx="12" cy="12" r="9" /><path d="M8.5 14.5A4 4 0 0 0 15.5 14.5" /><line x1="9" y1="9.5" x2="9.01" y2="9.5" /><line x1="15" y1="9.5" x2="15.01" y2="9.5" /></S>;

export const STICKER_TAGS = {
  opd: <><S><polyline points="17 1 21 5 17 9" /><path d="M3 11V9a4 4 0 0 1 4-4h14" /><polyline points="7 23 3 19 7 15" /><path d="M21 13v2a4 4 0 0 1-4 4H3" /></S><span>Transfer · OPD</span></>,
  tube: <><S><path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2" /><path d="M9.6 4.6A2 2 0 1 1 11 8H2" /><path d="M12.6 19.4A2 2 0 1 0 14 16H2" /></S><span>Airway Care</span></>,
  er: <><S><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" /></S><span>ER &amp; O2</span></>
};

/* ไอคอนแถบสรุปยอด */
export const BAND_ICONS = {
  users: <S><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></S>,
  clock: <S><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></S>,
  check: <S><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></S>,
  alert: <S><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></S>
};
