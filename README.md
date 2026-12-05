# Ulist

Extension cho YouTube trên Chrome, Edge và Firefox (Manifest V3). Logo là chữ **Ulist** màu đỏ, giao diện vuông vức, mọi tương tác đều có hiệu ứng morph.

- Nút **Ulist** nằm bên phải logo YouTube, bấm để mở cửa sổ quản lý nổi trên trang.
- **Playlist**: danh sách bên trái, playlist nghe gần nhất bên phải. Mặc định xáo ngẫu nhiên; có thể sắp theo ngày cũ/mới, lượt xem, hoặc sao (3 mức) do bạn tự gắn.
- **Kênh**: thêm bằng URL, `@handle` hoặc ID; hiển thị video mới nhất của kênh như một playlist.
- Mở video thì cửa sổ tự ẩn và phát bình thường; danh sách đang chọn tự chạy tiếp.
- Nút **+Ulist** bên trái nút Like: thêm/xoá video khỏi playlist, chấm sao, thêm kênh.
- **Lyric** (LRCLIB, NetEase, lyrics.ovh): hiện khi tìm thấy, có bảng lyric riêng và chế độ **cửa sổ nổi** (Document Picture-in-Picture, luôn ở trên cùng trên Chrome/Edge; Firefox dùng cửa sổ popup).
- **Đồng bộ Google Drive** hai chiều tự động, chọn được thư mục.
- Ngôn ngữ Tiếng Việt (mặc định) / English.

## Cài đặt

```bash
python3 build.py
```

Tạo `dist/chrome` (dùng cho cả Chrome và Edge) và `dist/firefox`, kèm file zip.

- Chrome / Edge: `chrome://extensions` hoặc `edge://extensions` → bật Developer mode → Load unpacked → chọn `dist/chrome`.
- Firefox: `about:debugging#/runtime/this-firefox` → Load Temporary Add-on → chọn `dist/firefox/manifest.json`.

## Đồng bộ Google Drive

1. Vào Google Cloud Console, tạo OAuth Client ID loại **Web application**, bật **Google Drive API**.
2. Thêm *Authorized redirect URI* đúng như hiển thị trong Ulist → Cài đặt (Chrome/Edge: ID cố định nhờ `key` trong manifest, ví dụ `https://<id>.chromiumapp.org/`).
3. Dán Client ID, bấm Kết nối, chọn thư mục. Dữ liệu lưu ở `ulist-data.json` trong thư mục đó và được gộp theo thời gian sửa từng mục.

Quyền `drive` đầy đủ là cần thiết để duyệt và chọn thư mục có sẵn.

## Cấu trúc

`src/` mã nguồn dùng chung; `build.py` sinh manifest riêng cho từng trình duyệt; `test/harness.html` trang giả lập YouTube để thử giao diện.
