-- Chạy toàn bộ đoạn SQL này trong Supabase Dashboard -> SQL Editor

-- ============================================================
-- 1. HỒ SƠ KHÁCH HÀNG GỬI TỪ /nhap-thong-tin
-- ============================================================
create table if not exists public.wedding_submissions (
  id text primary key,
  secret_token text not null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.wedding_submissions enable row level security;
grant insert on table public.wedding_submissions to anon;

drop policy if exists "Allow public insert submission" on public.wedding_submissions;
create policy "Allow public insert submission"
  on public.wedding_submissions
  for insert
  to anon
  with check (true);

create or replace function public.get_wedding_submission(p_id text, p_token text)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_payload jsonb;
begin
  select payload into v_payload
  from public.wedding_submissions
  where id = p_id and secret_token = p_token
  limit 1;
  return v_payload;
end;
$$;

grant execute on function public.get_wedding_submission(text, text) to anon;

-- ============================================================
-- 2. CẤU HÌNH MASTER DATA CHÍNH THỨC (MỌI KHÁCH ĐỀU ĐỌC ĐƯỢC)
-- ============================================================
create table if not exists public.wedding_config (
  id text primary key default 'active',
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.wedding_config enable row level security;
grant select on table public.wedding_config to anon;

drop policy if exists "Allow public read active config" on public.wedding_config;
create policy "Allow public read active config"
  on public.wedding_config
  for select
  to anon
  using (id = 'active');

-- Chỉ cho phép ghi khi khớp mã PIN Admin (bảo mật tuyệt đối)
create or replace function public.save_wedding_config(p_pin text, p_payload jsonb)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_current_pin text;
begin
  select coalesce(payload->'general'->>'adminPin', '2026')
  into v_current_pin
  from public.wedding_config
  where id = 'active'
  limit 1;

  if v_current_pin is null then
    v_current_pin := '2026';
  end if;

  if trim(coalesce(p_pin, '')) <> trim(v_current_pin) then
    return jsonb_build_object('ok', false, 'error', 'Mã PIN không chính xác, không thể lưu lên Cloud.');
  end if;

  insert into public.wedding_config (id, payload, updated_at)
  values ('active', p_payload, now())
  on conflict (id) do update
    set payload = excluded.payload,
        updated_at = now();

  return jsonb_build_object('ok', true);
end;
$$;

grant execute on function public.save_wedding_config(text, jsonb) to anon;

-- ============================================================
-- 3. XÁC NHẬN THAM DỰ (RSVP) — CHỐNG CỘNG DỒN BẰNG guest_key
-- ============================================================
create table if not exists public.rsvp_responses (
  id uuid default gen_random_uuid() primary key,
  guest_key text unique not null,
  guest_code text,
  name text not null,
  attending boolean not null default true,
  guest_count int not null default 1,
  side text not null default 'both',
  note text default '',
  updated_at timestamptz not null default now()
);

alter table public.rsvp_responses enable row level security;

-- BẢO MẬT RSVP: Thu hồi quyền đọc trực tiếp toàn bảng từ anon (tránh lộ danh sách qua API/DevTools)
revoke select on table public.rsvp_responses from anon;
drop policy if exists "Allow public read rsvp" on public.rsvp_responses;

-- Cho phép khách tra cứu DUY NHẤT bản ghi của chính mình theo guest_key hoặc guest_code (tối đa 1 dòng)
create or replace function public.lookup_my_rsvp(
  p_guest_key text default '',
  p_guest_code text default ''
)
returns setof public.rsvp_responses
language plpgsql
security definer
as $$
declare
  v_key text := lower(trim(coalesce(p_guest_key, '')));
  v_code text := lower(trim(coalesce(p_guest_code, '')));
begin
  if v_key = '' and v_code = '' then
    return;
  end if;

  return query
  select r.*
  from public.rsvp_responses r
  where (v_code <> '' and lower(coalesce(r.guest_code, '')) = v_code)
     or (v_key <> '' and lower(r.guest_key) = v_key)
  order by r.updated_at desc
  limit 1;
end;
$$;

grant execute on function public.lookup_my_rsvp(text, text) to anon;

-- Chỉ Admin/Chủ tiệc nhập đúng mã PIN mới đọc được toàn bộ danh sách RSVP
create or replace function public.get_rsvp_responses_admin(p_pin text)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_current_pin text;
  v_rows jsonb;
begin
  select coalesce(payload->'general'->>'adminPin', '2026')
  into v_current_pin
  from public.wedding_config
  where id = 'active'
  limit 1;

  if trim(coalesce(p_pin, '')) <> trim(coalesce(v_current_pin, '2026')) then
    return jsonb_build_object('ok', false, 'error', 'Mã PIN không chính xác.');
  end if;

  select coalesce(jsonb_agg(r order by r.updated_at desc), '[]'::jsonb)
  into v_rows
  from public.rsvp_responses r;

  return jsonb_build_object('ok', true, 'rows', v_rows);
end;
$$;

grant execute on function public.get_rsvp_responses_admin(text) to anon;

create or replace function public.upsert_rsvp_response(
  p_guest_key text,
  p_guest_code text,
  p_name text,
  p_attending boolean,
  p_guest_count int,
  p_side text,
  p_note text
)
returns public.rsvp_responses
language plpgsql
security definer
as $$
declare
  v_row public.rsvp_responses;
begin
  insert into public.rsvp_responses (guest_key, guest_code, name, attending, guest_count, side, note, updated_at)
  values (
    p_guest_key,
    nullif(trim(coalesce(p_guest_code, '')), ''),
    trim(p_name),
    p_attending,
    case when p_attending then greatest(1, least(20, coalesce(p_guest_count, 1))) else 0 end,
    case when p_side in ('groom', 'bride', 'both') then p_side else 'both' end,
    coalesce(p_note, ''),
    now()
  )
  on conflict (guest_key) do update
    set guest_code = coalesce(excluded.guest_code, public.rsvp_responses.guest_code),
        name = excluded.name,
        attending = excluded.attending,
        guest_count = excluded.guest_count,
        side = excluded.side,
        note = excluded.note,
        updated_at = now()
  returning * into v_row;

  return v_row;
end;
$$;

grant execute on function public.upsert_rsvp_response(text, text, text, boolean, int, text, text) to anon;

create or replace function public.delete_rsvp_response(p_pin text, p_id uuid)
returns boolean
language plpgsql
security definer
as $$
declare
  v_current_pin text;
begin
  select coalesce(payload->'general'->>'adminPin', '2026')
  into v_current_pin
  from public.wedding_config
  where id = 'active'
  limit 1;

  if trim(coalesce(p_pin, '')) <> trim(coalesce(v_current_pin, '2026')) then
    return false;
  end if;

  delete from public.rsvp_responses where id = p_id;
  return true;
end;
$$;

grant execute on function public.delete_rsvp_response(text, uuid) to anon;

-- ============================================================
-- 4. SỔ LƯU BÚT (LỜI CHÚC CÔNG KHAI)
-- ============================================================
create table if not exists public.guestbook_wishes (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  message text not null,
  timestamp_label text not null,
  created_at timestamptz not null default now()
);

alter table public.guestbook_wishes enable row level security;
grant select, insert on table public.guestbook_wishes to anon;

drop policy if exists "Allow public read wishes" on public.guestbook_wishes;
create policy "Allow public read wishes"
  on public.guestbook_wishes
  for select
  to anon
  using (true);

drop policy if exists "Allow public insert wishes" on public.guestbook_wishes;
create policy "Allow public insert wishes"
  on public.guestbook_wishes
  for insert
  to anon
  with check (true);

create or replace function public.delete_guestbook_wish(p_pin text, p_id uuid)
returns boolean
language plpgsql
security definer
as $$
declare
  v_current_pin text;
begin
  select coalesce(payload->'general'->>'adminPin', '2026')
  into v_current_pin
  from public.wedding_config
  where id = 'active'
  limit 1;

  if trim(coalesce(p_pin, '')) <> trim(coalesce(v_current_pin, '2026')) then
    return false;
  end if;

  delete from public.guestbook_wishes where id = p_id;
  return true;
end;
$$;

grant execute on function public.delete_guestbook_wish(text, uuid) to anon;

-- ============================================================
-- 5. STORAGE BUCKET ẢNH CƯỚI
-- ============================================================
insert into storage.buckets (id, name, public)
values ('wedding-photos', 'wedding-photos', true)
on conflict (id) do nothing;

drop policy if exists "Allow public upload wedding photos" on storage.objects;
create policy "Allow public upload wedding photos"
  on storage.objects
  for insert
  to anon
  with check (bucket_id = 'wedding-photos');

drop policy if exists "Allow public read wedding photos" on storage.objects;
create policy "Allow public read wedding photos"
  on storage.objects
  for select
  to anon
  using (bucket_id = 'wedding-photos');
