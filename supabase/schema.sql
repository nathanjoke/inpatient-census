-- =====================================================================
--  Inpatient Census · Medical Male Ward 428 & 430  — Supabase schema
--  รันไฟล์นี้ทั้งไฟล์ใน Supabase Dashboard → SQL Editor (รันซ้ำได้)
--
--  กติกาการลบอัตโนมัติ
--   • ข้อมูลผู้ป่วยทุกรายการจะถูกลบเมื่อครบ 7 วันนับจากเวลาที่กดเพิ่ม
--   • รายการที่สถานะ "จอง Admit" จะนับถอยหลัง 24 ชม. นับจากเวลาที่จอง
--     ถ้ายังไม่เปลี่ยนสถานะ (เช่น รับเข้าวอร์ดแล้ว) ภายใน 24 ชม. จะถูกลบทิ้ง
--   • ประวัติการบันทึก (Audit Log) เก็บไว้ 7 วัน
--   • pg_cron ทำงานทุก 1 นาที และหน้าเว็บกรองรายการที่หมดเวลาออกทันทีอยู่แล้ว
-- =====================================================================

create extension if not exists pgcrypto;
create extension if not exists pg_cron;

-- ---------- ผู้ใช้งาน (ผูกกับ Supabase Auth) ----------
create table if not exists public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  ward         text not null check (ward in ('428','430')),
  display_name text not null,
  created_at   timestamptz not null default now()
);

-- ---------- ผู้ป่วย ----------
create table if not exists public.patients (
  id          uuid primary key default gen_random_uuid(),
  first_name  text not null,
  last_name   text not null,
  hn          text not null,
  category    text not null check (category in ('opd','tube','er')),
  from_ward   text not null,
  target_ward text not null check (target_ward in ('428','430')),
  dx          text not null,
  admit_at    timestamptz not null default now(),
  status      text not null default 'จอง Admit'
              check (status in ('จอง Admit','รับเข้าวอร์ดแล้ว','จำหน่ายแล้ว','ย้ายวอร์ดแล้ว','ยกเลิกการจอง')),
  nurse       text not null,
  note        text,
  booked_at   timestamptz,           -- เวลาเริ่มนับถอยหลัง 24 ชม. ของการจอง
  expires_at  timestamptz not null default (now() + interval '7 days'),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  created_by  text
);
create index if not exists patients_expires_idx on public.patients (expires_at);
create index if not exists patients_hn_idx on public.patients (lower(hn));

-- ---------- ประวัติการบันทึก ----------
create table if not exists public.audit_log (
  id      uuid primary key default gen_random_uuid(),
  at      timestamptz not null default now(),
  actor   text not null,
  ward    text not null default '-',
  action  text not null,
  patient text not null default '-',
  detail  text not null default ''
);
create index if not exists audit_at_idx on public.audit_log (at desc);

-- ---------- ฟังก์ชันช่วย ----------
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and ward = '428');
$$;

create or replace function public.cat_label(c text)
returns text language sql immutable as $$
  select case c when 'opd' then 'OPD / รับย้าย'
                when 'tube' then 'On Tube'
                when 'er' then 'ER / Oxygen / Room air'
                else c end;
$$;

-- ---------- คำนวณเวลาหมดอายุ + ป้องกันการแก้ฟิลด์ระบบ ----------
create or replace function public.patients_before_write()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  me text;
begin
  select display_name into me from public.profiles where id = auth.uid();

  if tg_op = 'INSERT' then
    new.created_at := now();
    new.created_by := coalesce(me, new.created_by, 'ระบบ');
    new.booked_at  := case when new.status = 'จอง Admit' then now() else null end;
  else
    new.id         := old.id;
    new.created_at := old.created_at;
    new.created_by := old.created_by;
    if new.status = 'จอง Admit' then
      -- เพิ่งเปลี่ยนกลับมาเป็นจอง → เริ่มนับ 24 ชม. ใหม่, ถ้ายังจองอยู่ → นับต่อจากเดิม
      new.booked_at := case when old.status = 'จอง Admit' then old.booked_at else now() end;
    else
      new.booked_at := null;
    end if;
  end if;

  new.updated_at := now();
  new.expires_at := least(
    new.created_at + interval '7 days',
    case when new.status = 'จอง Admit' then new.booked_at + interval '24 hours' end
  );
  return new;
end $$;

drop trigger if exists patients_before_write on public.patients;
create trigger patients_before_write
  before insert or update on public.patients
  for each row execute function public.patients_before_write();

-- ---------- บันทึก Audit อัตโนมัติ (ผู้ใช้แก้ไขเองไม่ได้) ----------
create or replace function public.patients_audit()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  me record;
begin
  select display_name, ward into me from public.profiles where id = auth.uid();
  insert into public.audit_log (actor, ward, action, patient, detail)
  values (
    coalesce(me.display_name, 'ระบบ'),
    coalesce(me.ward, '-'),
    case when tg_op = 'INSERT' then 'สร้างรายการจอง Admit' else 'แก้ไขข้อมูลผู้ป่วย' end,
    trim(new.first_name || ' ' || new.last_name) || ' (HN ' || new.hn || ')',
    case when tg_op = 'INSERT'
      then 'ประเภท ' || public.cat_label(new.category) || ' · ปลายทาง Ward ' || new.target_ward
      else 'สถานะ: ' || new.status || ' · ปลายทาง Ward ' || new.target_ward end
  );
  return new;
end $$;

drop trigger if exists patients_audit on public.patients;
create trigger patients_audit
  after insert or update on public.patients
  for each row execute function public.patients_audit();

-- ---------- ลบข้อมูลที่หมดเวลา (pg_cron เรียกทุกนาที) ----------
create or replace function public.purge_expired()
returns integer language plpgsql security definer set search_path = public as $$
declare
  n integer;
begin
  insert into public.audit_log (actor, ward, action, patient, detail)
  select 'ระบบอัตโนมัติ',
         p.target_ward,
         case when p.status = 'จอง Admit' and p.booked_at + interval '24 hours' <= now()
              then 'ลบรายการจองอัตโนมัติ (ครบ 24 ชม.)'
              else 'ลบข้อมูลอัตโนมัติ (ครบ 7 วัน)' end,
         trim(p.first_name || ' ' || p.last_name) || ' (HN ' || p.hn || ')',
         'ประเภท ' || public.cat_label(p.category) || ' · สถานะสุดท้าย: ' || p.status
  from public.patients p
  where p.expires_at <= now();

  delete from public.patients where expires_at <= now();
  get diagnostics n = row_count;

  delete from public.audit_log where at < now() - interval '7 days';
  return n;
end $$;

revoke all on function public.purge_expired() from public, anon, authenticated;

do $$
begin
  perform cron.unschedule('purge-expired-census');
exception when others then null;
end $$;
select cron.schedule('purge-expired-census', '* * * * *', $$select public.purge_expired()$$);

-- ---------- Row Level Security ----------
alter table public.profiles  enable row level security;
alter table public.patients  enable row level security;
alter table public.audit_log enable row level security;

drop policy if exists "profiles: read own" on public.profiles;
create policy "profiles: read own" on public.profiles
  for select to authenticated using (id = auth.uid());

drop policy if exists "patients: read" on public.patients;
create policy "patients: read" on public.patients
  for select to authenticated using (expires_at > now());

drop policy if exists "patients: admin insert" on public.patients;
create policy "patients: admin insert" on public.patients
  for insert to authenticated with check (public.is_admin());

drop policy if exists "patients: admin update" on public.patients;
create policy "patients: admin update" on public.patients
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "audit: read" on public.audit_log;
create policy "audit: read" on public.audit_log
  for select to authenticated using (at > now() - interval '7 days');

-- ไม่มี policy สำหรับ delete และการเขียน audit_log จากฝั่งเว็บ → ทำได้เฉพาะ trigger / cron

-- ---------- Realtime: ให้ Ward 430 เห็นการเปลี่ยนแปลงทันที ----------
do $$
begin
  alter publication supabase_realtime add table public.patients;
exception when others then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.audit_log;
exception when others then null;
end $$;
