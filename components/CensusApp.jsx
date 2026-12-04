'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { supabase, supabaseConfigured, fromRow, toRow, LOGIN_DOMAIN } from '@/lib/supabase';
import { INACTIVE, AUDIT_RETENTION_MS, expiresMs, cats } from '@/lib/census';
import LoginModal from './LoginModal';
import Topbar from './Topbar';
import { HomePage, PatientsPage, AuditPage } from './Pages';
import PatientForm from './PatientForm';
import PatientDetail from './PatientDetail';
import PrintPreview from './PrintPreview';
import { IconInfo } from './Icons';

const THEME_KEY = 'inpatient_census_theme_v1';

export default function CensusApp(){
  const [mounted, setMounted] = useState(false);
  const [theme, setTheme] = useState('light');
  const [user, setUser] = useState(null);          // { ward, name }
  const [authChecked, setAuthChecked] = useState(false);
  const [overlayState, setOverlayState] = useState('open'); // open | closing | hidden
  const [patientsRaw, setPatientsRaw] = useState([]);
  const [auditRaw, setAuditRaw] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState('home');        // home | patients | audit
  const [cat, setCat] = useState('all');
  const [modal, setModal] = useState(null);        // {type:'form', id} | {type:'view', id}
  const [print, setPrint] = useState(null);        // {type:'patient', id} | {type:'channel', key}
  const [toasts, setToasts] = useState([]);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const refetchTimer = useRef(null);

  const isAdmin = user?.ward === '428';

  /* ---------- toast ---------- */
  const toast = useCallback((msg) => {
    const id = Math.random().toString(36).slice(2);
    setToasts(t => [...t, { id, msg, leaving: false }]);
    setTimeout(() => setToasts(t => t.map(x => x.id === id ? { ...x, leaving: true } : x)), 2800);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3020);
  }, []);

  /* ---------- theme ---------- */
  useEffect(() => {
    setMounted(true);
    let saved = 'light';
    try { if (localStorage.getItem(THEME_KEY) === 'dark') saved = 'dark'; } catch (e) {}
    setTheme(saved);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try { localStorage.setItem(THEME_KEY, theme); } catch (e) {}
  }, [theme, mounted]);

  const toggleTheme = useCallback(() => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    toast(next === 'dark' ? 'เปิดใช้งานโหมดมืดแล้ว' : 'เปิดใช้งานโหมดสว่างแล้ว');
  }, [theme, toast]);

  /* ---------- data ---------- */
  const fetchAll = useCallback(async () => {
    if (!supabase) return;
    const [p, a] = await Promise.all([
      supabase.from('patients').select('*').order('created_at', { ascending: false }),
      supabase.from('audit_log').select('*').order('at', { ascending: false }).limit(500)
    ]);
    if (!p.error) setPatientsRaw((p.data || []).map(fromRow));
    if (!a.error) setAuditRaw(a.data || []);
    if (p.error) toast('โหลดข้อมูลผู้ป่วยไม่สำเร็จ: ' + p.error.message);
    setNowMs(Date.now());
  }, [toast]);

  const scheduleRefetch = useCallback(() => {
    clearTimeout(refetchTimer.current);
    refetchTimer.current = setTimeout(fetchAll, 250);
  }, [fetchAll]);

  /* โหลดโปรไฟล์ (วอร์ด/ชื่อ) ของผู้ใช้ที่ล็อกอินอยู่ */
  const loadProfile = useCallback(async () => {
    const { data: { user: au } } = await supabase.auth.getUser();
    if (!au) return null;
    const { data, error } = await supabase.from('profiles').select('ward, display_name').eq('id', au.id).maybeSingle();
    if (error || !data) return null;
    return { ward: data.ward, name: data.display_name };
  }, []);

  /* กู้ session เดิมเมื่อเปิดหน้าใหม่ */
  useEffect(() => {
    if (!supabase) { setAuthChecked(true); return; }
    let alive = true;
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const prof = await loadProfile();
        if (alive && prof) {
          setUser(prof);
          setOverlayState('hidden');
        }
      }
      if (alive) setAuthChecked(true);
    })();
    return () => { alive = false; };
  }, [loadProfile]);

  /* เมื่อล็อกอินแล้ว: โหลดข้อมูล + realtime + รีเฟรชเป็นระยะ */
  useEffect(() => {
    if (!user || !supabase) return;
    setLoading(true);
    fetchAll().finally(() => setLoading(false));

    const ch = supabase
      .channel('census-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'patients' }, scheduleRefetch)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'audit_log' }, scheduleRefetch)
      .subscribe();

    const tick = setInterval(() => setNowMs(Date.now()), 5000);
    const poll = setInterval(fetchAll, 60000);
    const onFocus = () => fetchAll();
    window.addEventListener('focus', onFocus);
    return () => {
      supabase.removeChannel(ch);
      clearInterval(tick);
      clearInterval(poll);
      window.removeEventListener('focus', onFocus);
    };
  }, [user, fetchAll, scheduleRefetch]);

  /* ตัดรายการที่หมดเวลาออกทันที (ไม่ต้องรอ pg_cron) */
  const patients = useMemo(() => patientsRaw.filter(p => expiresMs(p) > nowMs), [patientsRaw, nowMs]);
  const audit = useMemo(
    () => auditRaw.filter(a => nowMs - new Date(a.at).getTime() < AUDIT_RETENTION_MS),
    [auditRaw, nowMs]
  );
  const active = useMemo(() => patients.filter(p => !INACTIVE.includes(p.status)), [patients]);

  /* แจ้งเตือนเมื่อมีรายการหมดเวลาและหายไป */
  const prevIds = useRef(null);
  useEffect(() => {
    const ids = new Set(patients.map(p => p.id));
    if (prevIds.current) {
      const gone = patientsRaw.filter(p => prevIds.current.has(p.id) && !ids.has(p.id) && expiresMs(p) <= nowMs);
      if (gone.length) toast(`ลบข้อมูลผู้ป่วยที่หมดเวลาอัตโนมัติ ${gone.length} รายการ`);
    }
    prevIds.current = ids;
  }, [patients]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- auth ---------- */
  const login = useCallback(async (username, password) => {
    if (!supabase) return 'ยังไม่ได้ตั้งค่า Supabase (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY)';
    const u = String(username || '').replace(/[\s​-‍⁠﻿]/g, '').toLowerCase();
    const pw = String(password || '').replace(/[​-‍⁠﻿]/g, '').trim();
    if (!u || !pw) return 'ชื่อผู้ใช้งานหรือรหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง';
    const email = u.includes('@') ? u : `${u}@${LOGIN_DOMAIN}`;
    const { error } = await supabase.auth.signInWithPassword({ email, password: pw });
    if (error) return 'ชื่อผู้ใช้งานหรือรหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง';
    const prof = await loadProfile();
    if (!prof) {
      await supabase.auth.signOut();
      return 'บัญชีนี้ยังไม่ได้ผูกกับวอร์ด (ตาราง profiles) กรุณาติดต่อผู้ดูแลระบบ';
    }
    setUser(prof);
    setPage('home');
    setCat('all');
    setOverlayState('closing');
    setTimeout(() => setOverlayState('hidden'), 260);
    toast(`เข้าสู่ระบบในฐานะ ${prof.name} เรียบร้อยแล้ว`);
    return null;
  }, [loadProfile, toast]);

  const logout = useCallback(async () => {
    try { await supabase?.auth.signOut(); } catch (e) {}
    setUser(null);
    setPage('home');
    setCat('all');
    setModal(null);
    setPrint(null);
    setPatientsRaw([]);
    setAuditRaw([]);
    setOverlayState('open');
  }, []);

  /* ---------- save ---------- */
  const savePatient = useCallback(async (id, values) => {
    if (!isAdmin) return 'สิทธิ์ของคุณดูข้อมูลได้อย่างเดียว';
    const hn = values.hn.trim().toLowerCase();
    const duplicate = patients.find(x =>
      String(x.hn).trim().toLowerCase() === hn && x.id !== id && !INACTIVE.includes(x.status)
    );
    if (duplicate) return { dupHn: values.hn };

    const row = toRow(values);
    const res = id
      ? await supabase.from('patients').update(row).eq('id', id).select().single()
      : await supabase.from('patients').insert(row).select().single();
    if (res.error) return 'บันทึกไม่สำเร็จ: ' + res.error.message;

    const saved = fromRow(res.data);
    setPatientsRaw(list => id ? list.map(x => x.id === id ? saved : x) : [saved, ...list]);
    setModal(null);
    toast(id ? 'บันทึกการแก้ไขข้อมูลผู้ป่วยแล้ว' : 'เพิ่มรายการจอง Admit เรียบร้อยแล้ว');
    scheduleRefetch();
    return null;
  }, [isAdmin, patients, toast, scheduleRefetch]);

  /* ---------- navigation ---------- */
  const goHome = useCallback(() => { setPage('home'); setCat('all'); }, []);
  const goCategory = useCallback(k => { setCat(k); setPage('patients'); }, []);
  const goPage = useCallback(p => { setPage(p); if (p !== 'patients') setCat('all'); }, []);

  const openChannelPrint = useCallback((k) => {
    const key = Object.prototype.hasOwnProperty.call(cats, k) ? k : 'all';
    const n = active.filter(p => key === 'all' || p.category === key).length;
    if (!n) {
      toast(key === 'all' ? 'ยังไม่มีผู้ป่วยที่ยังดำเนินการในระบบ' : `ช่อง “${cats[key].label}” ยังไม่มีผู้ป่วยที่ยังดำเนินการ`);
      return;
    }
    setModal(null);
    setPrint({ type: 'channel', key });
  }, [active, toast]);

  /* Esc ปิดหน้าต่าง */
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape' && modal && !print) setModal(null); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [modal, print]);

  const ctx = {
    user, isAdmin, patients, active, audit, nowMs, cat, loading,
    goHome, goCategory, goPage, toast, openChannelPrint,
    openForm: (id = null) => isAdmin && setModal({ type: 'form', id }),
    viewPatient: id => setModal({ type: 'view', id })
  };

  const modalPatient = modal?.id ? patients.find(p => p.id === modal.id) : null;
  const portal = (node, id) => (mounted && document.getElementById(id) ? createPortal(node, document.getElementById(id)) : null);

  return (
    <>
      {overlayState !== 'hidden' && (
        <LoginModal
          closing={overlayState === 'closing'}
          theme={theme}
          onToggleTheme={toggleTheme}
          onLogin={login}
          configured={supabaseConfigured}
          ready={authChecked}
        />
      )}

      <div id="appScreen" className={`app ${user ? '' : 'is-locked'}`}>
        <Topbar user={user} theme={theme} onToggleTheme={toggleTheme} onLogout={logout} onHome={goHome} />
        <main className={`workspace-container ${page === 'home' ? 'is-home' : ''}`} id="mainContent">
          {page === 'home' && <HomePage ctx={ctx} />}
          {page === 'patients' && <PatientsPage ctx={ctx} />}
          {page === 'audit' && <AuditPage ctx={ctx} />}
        </main>
        <footer className="footer">INPATIENT CENSUS · MEDICAL MALE WARD 428 &amp; 430 · CLINICAL PROTOTYPE</footer>
      </div>

      {portal(
        <>
          {modal?.type === 'form' && (!modal.id || modalPatient) && (
            <PatientForm
              patient={modal.id ? modalPatient : null}
              currentCat={cat}
              userName={user?.name || ''}
              onClose={() => setModal(null)}
              onSave={savePatient}
            />
          )}
          {modal?.type === 'view' && modalPatient && (
            <PatientDetail
              p={modalPatient}
              isAdmin={isAdmin}
              onClose={() => setModal(null)}
              onEdit={() => setModal({ type: 'form', id: modalPatient.id })}
              onPrint={() => { setModal(null); setPrint({ type: 'patient', id: modalPatient.id }); }}
            />
          )}
        </>,
        'modalRoot'
      )}

      {portal(
        print && (
          <PrintPreview
            print={print}
            patients={patients}
            active={active}
            userName={user?.name}
            onClose={(backToDetail) => {
              const id = print.type === 'patient' ? print.id : null;
              setPrint(null);
              if (backToDetail && id) setModal({ type: 'view', id });
            }}
          />
        ),
        'printRoot'
      )}

      {portal(
        toasts.map(t => (
          <div
            key={t.id}
            className="toast"
            style={t.leaving ? { opacity: 0, transform: 'translateY(8px)', transition: 'all .2s ease' } : undefined}
          >
            <IconInfo /><span>{t.msg}</span>
          </div>
        )),
        'toastRoot'
      )}
    </>
  );
}
