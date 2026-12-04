-- =====================================================================
--  ผูกบัญชีผู้ใช้กับวอร์ด (รันหลังจากสร้างผู้ใช้ใน Authentication แล้ว)
--
--  1) Supabase Dashboard → Authentication → Users → Add user → Create new user
--       Email: 428@census.local   Password: (ตั้งรหัสที่คาดเดายาก)   ✔ Auto Confirm User
--       Email: 430@census.local   Password: (ตั้งรหัสที่คาดเดายาก)   ✔ Auto Confirm User
--     * โดเมน "census.local" ต้องตรงกับค่า NEXT_PUBLIC_LOGIN_EMAIL_DOMAIN
--     * หน้าเว็บให้พิมพ์แค่ "428" หรือ "430" ระบบจะต่อโดเมนให้เอง
--  2) รัน SQL ด้านล่าง
-- =====================================================================

insert into public.profiles (id, ward, display_name)
select id, '428', 'พยาบาลผู้ดูแล Ward 428' from auth.users where email = '428@census.local'
on conflict (id) do update set ward = excluded.ward, display_name = excluded.display_name;

insert into public.profiles (id, ward, display_name)
select id, '430', 'ผู้ติดตาม Ward 430' from auth.users where email = '430@census.local'
on conflict (id) do update set ward = excluded.ward, display_name = excluded.display_name;

-- ตรวจสอบ
select p.ward, p.display_name, u.email from public.profiles p join auth.users u on u.id = p.id;

-- ปิดการสมัครสมาชิกเอง: Authentication → Sign In / Providers → Email → ปิด "Allow new users to sign up"
