import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const supabaseConfigured = Boolean(url && anon);

export const supabase = supabaseConfigured
  ? createClient(url, anon, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: 'inpatient_census_auth' }
    })
  : null;

export const LOGIN_DOMAIN = process.env.NEXT_PUBLIC_LOGIN_EMAIL_DOMAIN || 'census.local';

/* แปลงแถวจากฐานข้อมูล (snake_case) ให้เป็นรูปแบบเดียวกับต้นฉบับ */
export function fromRow(r){
  return {
    id: r.id,
    firstName: r.first_name,
    lastName: r.last_name,
    hn: r.hn,
    category: r.category,
    fromWard: r.from_ward,
    targetWard: r.target_ward,
    dx: r.dx,
    admitAt: r.admit_at,
    status: r.status,
    nurse: r.nurse,
    note: r.note || '',
    bookedAt: r.booked_at,
    expiresAt: r.expires_at,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    createdBy: r.created_by
  };
}

export function toRow(v){
  return {
    first_name: v.firstName,
    last_name: v.lastName,
    hn: v.hn,
    category: v.category,
    from_ward: v.fromWard,
    target_ward: v.targetWard,
    dx: v.dx,
    admit_at: v.admitAt,
    status: v.status,
    nurse: v.nurse,
    note: v.note || null
  };
}
