# Lịch Âm Dương – phần mềm desktop Windows (Electron + React + TypeScript)

Lịch âm dương Việt Nam (UTC+7), ghi chú, nhắc việc bằng thông báo Windows, chạy nền ở khay hệ thống.
Dữ liệu: `%APPDATA%\lich-am-duong\lich-data.json` (kèm `.bak`), không nằm trong thư mục cài đặt.

## Lấy file cài đặt bằng GitHub (không cần cài gì trên máy)

1. Tạo tài khoản tại https://github.com (miễn phí) và đăng nhập.
2. Bấm dấu **+** ở góc phải trên → **New repository**. Đặt tên (ví dụ `lich-am-duong`), chọn **Private** hoặc **Public**, **không** tick "Add a README" → **Create repository**.
3. Cài Git cho Windows từ https://git-scm.com (nhấn Next đến hết).
4. Mở thư mục dự án (nơi có `package.json`), gõ `cmd` vào thanh địa chỉ, nhấn Enter, rồi chạy lần lượt (thay `TEN-CUA-BAN` bằng tên tài khoản GitHub):
   ```
   git init
   git add .
   git commit -m "Lich Am Duong"
   git branch -M main
   git remote add origin https://github.com/TEN-CUA-BAN/lich-am-duong.git
   git push -u origin main
   ```
   Lần đầu Git sẽ mở cửa sổ đăng nhập GitHub, hãy đăng nhập.
   (Không nên kéo thả thư mục lên web vì thư mục ẩn `.github` thường bị bỏ sót.)
5. Vào repo trên GitHub → thẻ **Actions** → chọn **Build Windows installer** (có thể phải bấm "I understand my workflows, enable them"). Mỗi lần đẩy mã, nó tự chạy; hoặc bấm **Run workflow** để chạy thủ công. Mất khoảng 5–10 phút.
6. Khi có dấu ✓ xanh, bấm vào lần chạy đó, kéo xuống mục **Artifacts**, tải **LichAmDuong-Setup** (file .zip), giải nén được `LichAmDuong-Setup.exe`.
7. Chạy `LichAmDuong-Setup.exe` để cài trên Windows 10/11 x64. Gỡ cài đặt tại *Settings → Apps → Installed apps*.

Nếu có dấu ✗ đỏ: bấm vào bước bị đỏ, sao chép thông báo lỗi và gửi lại để được sửa.

Windows có thể hiện "Windows protected your PC" vì file chưa ký số: bấm **More info → Run anyway**.

Muốn có trang tải trực tiếp: gõ `git tag v1.0.0` rồi `git push origin v1.0.0`, file sẽ nằm ở mục **Releases** của repo.

## Tự build trên máy (tùy chọn)
Cần Node.js 20 LTS: `npm install`, `npm test`, `npm run start` (chạy thử), `npm run dist` (tạo `dist\LichAmDuong-Setup.exe`).
