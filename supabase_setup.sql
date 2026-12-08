-- Chạy đoạn SQL này trong Supabase Dashboard -> SQL Editor để kích hoạt chế độ Hybrid Cloud miễn phí & bảo mật

-- 1. Tạo bảng lưu hồ sơ khách hàng gửi lên từ /nhap-thong-tin
create table if not exists public.wedding_submissions (
  id text primary key,
  secret_token text not null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

-- Bật Row Level Security (RLS)
alter table public.wedding_submissions enable row level security;

-- Cho phép khách điền form gửi mới (INSERT), nhưng CẤM đọc toàn bộ bảng (SELECT) để bảo mật thông tin
create policy "Allow public insert submission"
  on public.wedding_submissions
  for insert
  to anon
  with check (true);

-- 2. Hàm RPC bảo mật: chỉ trả về dữ liệu khi Admin gửi đúng cả id VÀ secret_token trong link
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

-- 3. Tạo Storage Bucket công khai tên 'wedding-photos' để lưu ảnh WebP khách upload
insert into storage.buckets (id, name, public)
values ('wedding-photos', 'wedding-photos', true)
on conflict (id) do nothing;

create policy "Allow public upload wedding photos"
  on storage.objects
  for insert
  to anon
  with check (bucket_id = 'wedding-photos');

create policy "Allow public read wedding photos"
  on storage.objects
  for select
  to anon
  using (bucket_id = 'wedding-photos');
