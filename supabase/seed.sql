-- (ไม่บังคับ) ข้อมูลผู้ป่วยตัวอย่างสำหรับทดลองระบบ — ห้ามรันบนระบบที่ใช้งานจริงแล้ว
-- รายการทั้งหมดจะหายเองตามกติกา 24 ชม. / 7 วัน
insert into public.patients (first_name, last_name, hn, category, from_ward, target_ward, dx, admit_at, status, nurse, note) values
('สมชาย','ใจดี','68001245','tube','ER','428','Severe Pneumonia with Acute Respiratory Failure (On ETT)', now() - interval '90 minutes','จอง Admit','พยาบาลผู้ดูแล Ward 428','เตรียมเครื่องช่วยหายใจ Bird / Ventilator เตียง 428-02'),
('วิชัย','รักษ์สุข','68004891','er','ER','430','Acute Decompensated Heart Failure (ADHF), On O2 Cannula 3 LPM', now() - interval '3 hours','รับเข้าวอร์ดแล้ว','พยาบาลผู้ดูแล Ward 428','Strict I/O, Daily weight, On Foley catheter'),
('ประเสริฐ','มั่นคง','67998312','opd','OPD','428','Cirrhosis with Upper GI Bleeding (Stable, Post-EGD)', now() - interval '5 hours','รับเข้าวอร์ดแล้ว','พยาบาลผู้ดูแล Ward 428','NPO หลังส่องกล้อง, นัดติดตาม CBC ทุก 6 ชม.'),
('อนันต์','เจริญกิจ','68009104','er','ER','428','Sepsis from Urinary Tract Infection (Room air)', now() - interval '48 minutes','จอง Admit','พยาบาลผู้ดูแล Ward 428','ให้ Ceftriaxone 2g IV stat จาก ER แล้ว'),
('ธนากร','ศิริวัฒน์','67884210','opd','Ward 5','430','COPD with Acute Exacerbation (Step down from ICU)', now() - interval '7 hours','จอง Admit','พยาบาลผู้ดูแล Ward 428','รอเคลียร์เตียง 430-05 ช่วงบ่าย');
