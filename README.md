# Inpatient Census · Medical Male Ward 428 & 430

> **English summary**
>
> A real-time inpatient census web app for two medical wards (428 and 430), built with
> **Next.js (App Router), Supabase (PostgreSQL, Auth, Realtime) and Vercel**.
>
> - **Role-based access with PostgreSQL Row Level Security:** Ward 428 can add and edit patients; Ward 430 is read-only.
> - **Realtime sync:** changes appear on every open screen immediately through Supabase Realtime.
> - **Automatic data retention in the database:** triggers set timestamps that users cannot edit, and
>   `pg_cron` runs every minute to remove "booked admission" entries after 24 hours and all entries after 7 days.
> - **Tamper-proof audit log:** written by database triggers only, kept for 7 days.
> - **Ward tools:** search and filters, patient detail view, A4 print layouts per patient and per category, CSV export, dark mode.
>
> Setup steps (in Thai) are below. The schema is in `supabase/schema.sql`. Sample data in `supabase/seed.sql` uses fictional patients.

เวอร์ชันใช้งานจริงของไฟล์ `inpatient_census_v13_fromward.html`
**Next.js (App Router) + Supabase (Postgres/Auth/Realtime) + Vercel**

หน้าตาและการทำงานเหมือนต้นฉบับ: หน้าล็อกอิน, หน้าแรก 3 ช่อง, แถบสรุปยอด, ตารางผู้ป่วย, ค้นหา/กรอง, เพิ่ม/แก้ไข, ดูรายละเอียด, พิมพ์ A4 รายคนและรายช่อง, ส่งออก CSV, Audit Log, โหมดมืด และสิทธิ์ Ward 428 (แก้ไขได้) / Ward 430 (ดูอย่างเดียว)

## กติกาการลบอัตโนมัติ (ทำงานที่ฐานข้อมูล)

| กรณี | เกิดอะไรขึ้น |
|---|---|
| เพิ่มผู้ป่วยทุกรายการ | ลบทิ้งเองเมื่อครบ **7 วัน** นับจากเวลาที่กดเพิ่ม |
| สถานะ **จอง Admit** | **นับถอยหลัง 24 ชม.** (แสดงเป็นนาฬิกา ชม:นาที:วินาที ในตาราง) ถ้ายังไม่เปลี่ยนสถานะภายใน 24 ชม. รายการจะหายไปเอง |
| เปลี่ยนเป็น "รับเข้าวอร์ดแล้ว" ฯลฯ | หยุดนับ 24 ชม. แต่ยังลบเมื่อครบ 7 วัน |
| เปลี่ยนกลับมาเป็น "จอง Admit" | เริ่มนับ 24 ชม. ใหม่ (ไม่เกินกำหนด 7 วันเดิม) |
| Audit Log | เก็บ 7 วัน และบันทึกการลบอัตโนมัติไว้ด้วย |

- `pg_cron` เรียก `purge_expired()` ทุก 1 นาที
- RLS ซ่อนรายการที่หมดเวลาทันที และหน้าเว็บก็กรองออกเองโดยไม่ต้องรอ cron
- เวลา `expires_at` / `booked_at` / `created_at` คำนวณใน trigger ฝั่งฐานข้อมูล ผู้ใช้แก้ไขเองไม่ได้
- Audit Log บันทึกด้วย trigger ผู้ใช้เขียนหรือลบเองไม่ได้

---

## ขั้นตอนติดตั้ง

### 1) สร้างโปรเจกต์ Supabase
1. สมัคร/เข้า https://supabase.com → **New project** (แนะนำ Region: Singapore)
2. **Database → Extensions** → เปิด `pg_cron`
3. **SQL Editor** → วางไฟล์ `supabase/schema.sql` ทั้งไฟล์ → Run

### 2) สร้างบัญชีผู้ใช้
1. **Authentication → Users → Add user → Create new user**
   - `428@census.local` + รหัสผ่านที่คาดเดายาก, ติ๊ก **Auto Confirm User**
   - `430@census.local` + รหัสผ่านที่คาดเดายาก, ติ๊ก **Auto Confirm User**
2. **SQL Editor** → รัน `supabase/users.sql` (ผูกบัญชีกับวอร์ด)
3. **Authentication → Sign In / Providers → Email** → ปิด *Allow new users to sign up*

ตอนล็อกอินให้พิมพ์ Username แค่ `428` หรือ `430` ระบบจะต่อ `@census.local` ให้เอง

> (ไม่บังคับ) อยากทดลองด้วยข้อมูลตัวอย่าง → รัน `supabase/seed.sql`

### 3) รันบนเครื่อง
```bash
cp .env.example .env.local      # ใส่ค่า URL และ anon key จาก Project Settings → API
npm install
npm run dev                     # http://localhost:3000
```

### 4) Deploy บน Vercel
1. push โฟลเดอร์นี้ขึ้น GitHub
2. https://vercel.com → **Add New → Project** → เลือก repo (Framework: Next.js)
3. **Environment Variables** ใส่ 3 ค่า:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_LOGIN_EMAIL_DOMAIN` = `census.local`
4. **Deploy**

---

## โครงสร้างไฟล์
```
app/layout.jsx, app/page.jsx, app/globals.css   ← CSS ชุดเดิมทั้งหมด (รวมโลโก้)
components/CensusApp.jsx     ← state หลัก, ล็อกอิน, โหลดข้อมูล, realtime
components/Pages.jsx         ← หน้าแรก 3 ช่อง, รายชื่อผู้ป่วย, Audit Log, นาฬิกานับถอยหลัง
components/PatientForm.jsx   ← ฟอร์มเพิ่ม/แก้ไข
components/PatientDetail.jsx ← หน้าต่างรายละเอียด
components/PrintPreview.jsx  ← พิมพ์ A4 รายคน / รายช่อง
lib/census.js, lib/supabase.js
supabase/schema.sql, users.sql, seed.sql
```

## ความปลอดภัยของข้อมูลผู้ป่วย
- `anon key` เปิดเผยในเบราว์เซอร์ได้ตามปกติ เพราะทุกตารางเปิด RLS: ต้องล็อกอินจึงอ่านได้ และเขียนได้เฉพาะ Ward 428
- ห้ามใส่ `service_role` key ลงในโปรเจกต์นี้
- ข้อมูลผู้ป่วยอยู่ภายใต้ PDPA ควรขออนุมัติจากหน่วยงานสารสนเทศของโรงพยาบาลก่อนใช้งานจริง
