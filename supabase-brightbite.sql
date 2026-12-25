-- جدول حالة عيادة برايت بايت على Supabase
-- شغّل الملف ده مرة واحدة في SQL Editor، وبعدين حط SUPABASE_URL وSUPABASE_SERVICE_ROLE_KEY في متغيرات بيئة الاستضافة
create table if not exists public.brightbite_state (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.brightbite_state enable row level security;

-- لا توجد سياسات وصول عام: الوصول من الخادم فقط بمفتاح service_role
revoke all on public.brightbite_state from anon, authenticated;
