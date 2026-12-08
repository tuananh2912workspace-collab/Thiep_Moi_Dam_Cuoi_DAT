# Kế hoạch Kỹ thuật Triển khai (Production Deployment Plan)
**Dự án:** Thiệp Cưới Online Minimalism Nâu  
**Kiến trúc:** Static SPA (Vite + React + TypeScript + TailwindCSS)  

---

## 1. Kiến trúc Lưu trữ Dữ liệu Thực tế (Master Data Production)

Hiện tại ở môi trường phát triển (`localhost`), trang `/admin` lưu dữ liệu vào `localStorage` của trình duyệt kết hợp file mặc định `src/data/wedding-data.json`. Khi đưa lên Internet, `localStorage` chỉ lưu cục bộ trên máy của bạn nên khách mời mở link từ điện thoại khác sẽ không thấy dữ liệu bạn vừa sửa ở `/admin`.

Để **bạn sửa ở `/admin` một lần là toàn bộ khách mời thấy ngay lập tức**, dưới đây là 3 giải pháp miễn phí tối ưu nhất:

| Tiêu chí | Phương án A: Supabase (Khuyên dùng) | Phương án B: Firebase Firestore | Phương án C: GitHub API Sync |
| :--- | :--- | :--- | :--- |
| **Chi phí Free Tier** | 0đ (500 MB DB, 5 GB egress, không giới hạn request hợp lý) | 0đ (Spark Plan: 1 GB DB, 50k reads/ngày, 20k writes/ngày) | 0đ (100% miễn phí theo repo GitHub) |
| **Tốc độ đồng bộ** | Tức thì (~50–120ms), không cần rebuild web | Tức thì (Realtime), không cần rebuild web | Trễ ~30–60 giây (nếu chờ rebuild) hoặc ~1s qua CDN |
| **Lưu RSVP & Lời chúc** | Rất tốt (lưu tập trung toàn bộ lời chúc & xác nhận khách mời) | Rất tốt (hỗ trợ realtime feed) | Không phù hợp lưu RSVP liên tục từ khách |
| **Độ dễ bảo trì** | Cao (PostgreSQL + REST API sẵn, quản trị trực quan) | Cao (NoSQL JSON document) | Trung bình (cần Personal Access Token bảo mật) |

### Quy trình tích hợp khuyến nghị (Supabase Free Tier):
1. Tạo 1 project miễn phí tại [supabase.com](https://supabase.com) (chọn region Singapore để có độ trễ thấp nhất về Việt Nam ~35ms).
2. Tạo 3 bảng đơn giản trong SQL Editor:
   - `wedding_config (id text primary key, payload jsonb, updated_at timestamptz)` — lưu toàn bộ Master Data.
   - `guestbook_wishes (id uuid default gen_random_uuid(), name text, message text, created_at timestamptz)` — lưu lời chúc từ khách mời.
   - `rsvp_responses (id uuid default gen_random_uuid(), name text, side text, attending boolean, guest_count int, note text, created_at timestamptz)` — lưu danh sách xác nhận tham dự.
3. Bảo mật ghi dữ liệu Admin bằng **Supabase RPC / Edge Function kiểm tra mã PIN** (hoặc Supabase Auth email/password cho cô dâu chú rể) thay vì lưu quyền ghi công khai.
4. Trong `src/context/WeddingDataContext.tsx`: khi load trang `/` sẽ `fetch` song song cấu hình mới nhất từ Supabase (có fallback ngay về `wedding-data.json` nếu mạng yếu, đảm bảo khách mời không bao giờ thấy màn hình trắng).

---

## 2. Nền tảng Hosting, CI/CD & Chi phí

### 2.1. Netlify có dùng được không?
**CÓ — Hoàn toàn dùng được và chạy rất mượt.**  
Vì dự án này dùng **Vite + React** biên dịch ra bộ file tĩnh (`dist/`), không phụ thuộc server Node.js, nên chạy nguyên bản trên **Netlify**, **Cloudflare Pages** và **Vercel**. Đồng thời dự án đã cấu hình sẵn file `public/_redirects` (`/* /index.html 200`) cho Netlify/Cloudflare Pages và `vercel.json` cho Vercel để các đường dẫn `/admin`, `/master-data`, `/dia-diem` không bao giờ gặp lỗi 404 khi tải lại trang.

### 2.2. So sánh 3 nền tảng Hosting miễn phí hàng đầu
| Nền tảng | Băng thông Free/tháng | Tốc độ CDN tại VN | Số lượng truy cập đồng thời | Phù hợp cho thiệp cưới |
| :--- | :--- | :--- | :--- | :--- |
| **Cloudflare Pages** *(Khuyên dùng số 1)* | **Không giới hạn (Unlimited)** | Rất nhanh (Edge node tại VN/SG) | Hàng chục nghìn lượt cùng lúc | Tuyệt đối an toàn khi gửi link kèm album ảnh & file nhạc MP3 5MB cho 500–1000 khách |
| **Vercel** | 100 GB / tháng | Nhanh (Edge Singapore/Global) | Rất cao | Dư sức cho 1 đám cưới (~5.000–10.000 lượt xem), giao diện CI/CD thân thiện |
| **Netlify** | 100 GB / tháng | Khá nhanh (Global CDN) | Rất cao | Dễ dùng nhất nếu muốn kéo-thả trực tiếp thư mục `dist/` mà chưa cần Git |

### 2.3. Dự toán Chi phí Triển khai & Vận hành
- **Hosting & CDN & Băng thông:** **0 VNĐ/tháng** (Cloudflare Pages / Vercel / Netlify Free Tier).
- **Chứng chỉ bảo mật SSL (HTTPS):** **0 VNĐ** (tự động cấp & gia hạn).
- **Database lưu Master Data / RSVP (Supabase):** **0 VNĐ/tháng**.
- **Tên miền riêng (tùy chọn):** Khoảng **250.000đ – 850.000đ / năm** tùy đuôi `.com`, `.online`, `.wedding`, hoặc `.vn` (nếu dùng tên miền phụ miễn phí như `nam-vy.pages.dev` hoặc `nam-vy.vercel.app` thì tổng chi phí là **0 VNĐ**).

### 2.4. Cách thức Push & Public lên Internet (CI/CD tự động)
1. **Đưa mã nguồn lên GitHub:**
   ```bash
   git init
   git add .
   git commit -m "Initial wedding invitation build"
   git branch -M main
   git remote add origin https://github.com/<username>/thiep-cuoi-minimalism.git
   git push -u origin main
   ```
2. **Kết nối Auto-Deploy (ví dụ trên Cloudflare Pages hoặc Netlify/Vercel):**
   - Đăng nhập **Cloudflare Dashboard -> Workers & Pages -> Create -> Pages -> Connect to Git** (hoặc **Netlify -> Add new site -> Import from Git**).
   - Chọn repository vừa push.
   - Thiết lập Build:
     - **Framework preset:** `Vite`
     - **Build command:** `npm run build`
     - **Output directory:** `dist`
   - Bấm **Save and Deploy**. Sau ~45 giây, website sẽ online với đường dẫn HTTPS chính thức. Mỗi lần sửa code và `git push`, hệ thống tự động build lại và public bản mới trong <1 phút.

---

## 3. Tên miền riêng (Custom Domain) & Chứng chỉ SSL

1. **Gợi ý chọn tên miền đẹp, dễ nhớ:**
   - Quốc tế: `namvy.wedding`, `hoangnamthaovy.com`, `namvy2026.online` (~250k–600k/năm qua Cloudflare Registrar hoặc Namecheap).
   - Việt Nam: `damcuoinamvy.vn` (~750k–850k/năm qua Mắt Bão, Nhân Hòa, Tenten).
2. **Hướng dẫn trỏ DNS về Hosting:**
   - **Cách tối ưu nhất (dùng DNS của Cloudflare — miễn phí):**
     - Thêm tên miền vào tài khoản Cloudflare và đổi 2 Nameserver tại nhà đăng ký tên miền sang Nameserver của Cloudflare.
     - Tại phần **Custom Domains** của Cloudflare Pages (hoặc Vercel/Netlify), nhập tên miền của bạn (ví dụ `namvy.wedding` và `www.namvy.wedding`).
     - Cloudflare/Vercel/Netlify sẽ tự động tạo bản ghi `CNAME` trỏ về domain triển khai (ví dụ `thiep-cuoi.pages.dev` hoặc `cname.vercel-dns.com`).
3. **Kích hoạt SSL (HTTPS) & Điều hướng chuẩn:**
   - Sau khi bản ghi DNS cập nhật (thường 5–15 phút), chứng chỉ **SSL/TLS (Let's Encrypt / Universal SSL)** được cấp tự động.
   - Bật **Always Use HTTPS** và **Redirect `www` về domain gốc** để khi gửi link trên Zalo không bị phân mảnh cache.

---

## 4. Tối ưu Chia sẻ Mạng xã hội (Open Graph) & Hiệu năng 4G/5G

### 4.1. Hiển thị Thumbnail Sang trọng trên Zalo, Messenger, Facebook
Các trình thu thập dữ liệu (crawler) của Zalo và Facebook **không chạy JavaScript**, chúng đọc trực tiếp thẻ `<meta>` trong file `index.html`. Do đó cần đảm bảo:
1. **Ảnh Thumbnail (`og:image`):**
   - Kích thước chuẩn **1200 × 630 px** (tỉ lệ 1.91:1), dung lượng dưới **300 KB** (dùng ảnh `.jpg` hoặc `.webp`, hiện đã đặt sẵn `/assets/og-preview.webp`).
   - Khi deploy với tên miền chính thức, cập nhật URL tuyệt đối đầy đủ giao thức `https://`:
     ```html
     <meta property="og:url" content="https://ten-mien-cua-ban.com/" />
     <meta property="og:title" content="Thiệp Cưới Hoàng Nam & Thảo Vy" />
     <meta property="og:description" content="Trân trọng kính mời bạn đến chung vui trong ngày trọng đại của chúng tôi." />
     <meta property="og:image" content="https://ten-mien-cua-ban.com/assets/og-preview.webp" />
     <meta property="og:image:width" content="1200" />
     <meta property="og:image:height" content="630" />
     ```
2. **Làm mới bộ nhớ đệm (Cache Busting) trước khi gửi thiệp hàng loạt:**
   - Dán link vào công cụ **Facebook Sharing Debugger** (`developers.facebook.com/tools/debug/`) và bấm **Scrape Again** để kiểm tra ảnh/tiêu đề hiển thị chuẩn.
   - Gửi thử link cho chính mình trên Zalo trước để Zalo lưu cache thumbnail đẹp trước khi gửi cho khách mời.

### 4.2. Tối ưu Tải nhanh trên Mạng 4G/5G
- **Nén ảnh WebP:** Toàn bộ ảnh cưới trong `public/assets/photos/` và trang trí `public/assets/theme/` đều sử dụng định dạng **WebP** (nhẹ hơn JPG/PNG 35–60%). Trong trang `/admin`, tính năng upload ảnh từ máy tính cũng tự động nén ảnh qua Canvas về chuẩn **WebP (max-width 1200px, quality 82%)** để tránh treo máy trên di động.
- **Tối ưu nhạc nền MP3:** File nhạc nền (`mot-doi.mp3`, ~5.5 MB) chỉ phát sau khi khách bấm **"Mở thiệp"**, tránh chặn luồng render ban đầu (First Contentful Paint). Nếu muốn tối ưu hơn nữa cho 3G/4G yếu, có thể nén audio về bitrate `96kbps–128kbps` (giảm dung lượng còn ~2.2 MB).
- **Cache Static Assets:** Trên Cloudflare Pages / Vercel / Netlify, thư mục `/assets/*` và `/fonts/*` tự động được phân phối qua HTTP/3 + Brotli/Gzip CDN toàn cầu, giúp thời gian mở thiệp trên 4G chỉ mất dưới **1.2 giây**.


---

## 5. Kích hoạt Form Khách hàng `/nhap-thong-tin` & Auto-Import Bảo mật (Hybrid Mode)

Hệ thống hỗ trợ cơ chế **Hybrid 2 chế độ** trong cùng codebase:
1. **Chế độ Offline / URL nén (mặc định khi chưa cấu hình `.env`):**
   - Khách nhập dữ liệu ở `/nhap-thong-tin`, xem **Bản nháp thiệp** (`/?previewDraft=...`) và sinh link gửi Admin.
   - Nếu dùng chữ và link ảnh ngoài, link `/admin?import=...` chứa dữ liệu nén `lz-string` chạy qua mọi thiết bị không cần server.
   - Nếu khách upload ảnh từ thiết bị cá nhân, bản nháp lưu trên trình duyệt (`?draftId=...`) hoặc tải gói `.json`.
2. **Chế độ Cloud miễn phí & bảo mật (khi điền `.env` từ Supabase Free Tier):**
   - Tạo project miễn phí trên Supabase, copy toàn bộ nội dung file `supabase_setup.sql` chạy trong **SQL Editor**.
   - Tạo file `.env` (theo mẫu `.env.example`) hoặc khai báo biến môi trường trên Cloudflare Pages / Vercel / Netlify:
     - `VITE_SUPABASE_URL`
     - `VITE_SUPABASE_ANON_KEY`
   - **Cơ chế bảo mật tích hợp:**
     - Bảng `wedding_submissions` bật **Row Level Security (RLS)** cấm truy vấn danh sách công khai; chỉ cho đọc đúng hồ sơ qua hàm RPC `get_wedding_submission(id, secret_token)` có token ngẫu nhiên 16 ký tự.
     - Link khách gửi cho Admin khi mở `/admin?importId=...&token=...` luôn bắt buộc nhập **mã PIN Admin** trước khi tự động Import.
     - Payload của khách tuyệt đối không thể ghi đè `adminPin` hay thông số quản trị hệ thống.
