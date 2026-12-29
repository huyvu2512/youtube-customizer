<div align="center">

<img src="web/assets/logo.png" alt="YouTube Customizer" width="88" height="88">

<h1>YouTube Customizer</h1>

<p><b>Tùy biến giao diện YouTube, lọc sạch nội dung, tối ưu hiệu năng, dịch phụ đề AI và điều khiển video thông minh trong một Userscript gọn nhẹ.</b></p>

<p><a href="https://github.com/huyvu2512/youtube-customizer/blob/main/README.md">English</a> · <a href="https://github.com/huyvu2512/youtube-customizer/blob/main/README_VI.md">Tiếng Việt</a></p>

<p>
  <a href="https://www.tampermonkey.net/"><img src="https://img.shields.io/badge/Tampermonkey-Userscript-black" alt="Tampermonkey"></a>
  <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript"><img src="https://img.shields.io/badge/JavaScript-ES6+-F7DF1E" alt="JavaScript"></a>
  <a href="https://www.w3.org/Style/CSS/"><img src="https://img.shields.io/badge/CSS3-Vanilla%20Dark-1572B6" alt="CSS3"></a>
  <a href="https://github.com/huyvu2512/youtube-customizer"><img src="https://img.shields.io/badge/Version-3.10.0-red" alt="Version"></a>
  <a href="https://github.com/huyvu2512/youtube-customizer/blob/main/LICENSE"><img src="https://img.shields.io/badge/License-GPLv3-blue.svg" alt="License: GPL v3"></a>
</p>

<p>
  <a href="https://github.com/huyvu2512/youtube-customizer/stargazers"><img src="https://img.shields.io/github/stars/huyvu2512/youtube-customizer?style=flat-square&label=Stars&color=FFCC00" alt="Stars"></a>
  <a href="https://github.com/huyvu2512/youtube-customizer/forks"><img src="https://img.shields.io/github/forks/huyvu2512/youtube-customizer?style=flat-square&label=Forks&color=6e7681" alt="Forks"></a>
  <a href="https://github.com/huyvu2512/youtube-customizer/issues"><img src="https://img.shields.io/github/issues/huyvu2512/youtube-customizer?style=flat-square&label=Issues&color=f85149" alt="Issues"></a>
  <a href="https://github.com/huyvu2512/youtube-customizer/commits/main"><img src="https://img.shields.io/github/last-commit/huyvu2512/youtube-customizer?style=flat-square&label=Last%20Commit&color=3fb950" alt="Last Commit"></a>
  <img src="https://visitor-badge.laobi.icu/badge?page_id=huyvu2512.youtube-customizer&left_text=Visitors&left_color=6e7681&right_color=FF0000" alt="Visitors">
</p>

<p><a href="https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/tampermonkey.user.js">Cài Đặt Script</a> · <a href="https://github.com/huyvu2512/youtube-customizer/blob/main/CHANGELOG.md">Lịch sử thay đổi</a> · <a href="https://github.com/huyvu2512/youtube-customizer/issues">Báo Lỗi</a> · <a href="https://github.com/huyvu2512/youtube-customizer/issues">Yêu Cầu Tính Năng</a></p>

</div>

---

<table align="center">
  <tr>
    <td align="center" valign="top" width="33%">
      <img src="web/assets/preview.png" alt="Tab Giao diện" width="260" height="323"><br>
      <sub><b>1. Giao diện</b> — Lưới 3–5 cột, Ambilight, Live Chat &amp; thông số</sub>
    </td>
    <td align="center" valign="top" width="33%">
      <img src="web/assets/preview1.png" alt="Tab Phụ đề" width="260" height="323"><br>
      <sub><b>2. Phụ đề</b> — Dịch AI song ngữ, live giọng nói &amp; nạp file</sub>
    </td>
    <td align="center" valign="top" width="33%">
      <img src="web/assets/preview2.png" alt="Tab Lọc" width="260" height="323"><br>
      <sub><b>3. Lọc</b> — Ẩn Shorts, Playables, Hội viên &amp; SponsorBlock</sub>
    </td>
  </tr>
  <tr>
    <td align="center" valign="top" width="33%">
      <img src="web/assets/preview3.png" alt="Tab Trình phát" width="260" height="323"><br>
      <sub><b>4. Trình phát</b> — Watermark, thẻ kết thúc, chia đoạn &amp; Live</sub>
    </td>
    <td align="center" valign="top" width="33%">
      <img src="web/assets/preview4.png" alt="Tab Tối ưu" width="260" height="323"><br>
      <sub><b>5. Tối ưu</b> — Độ phân giải, CPU Tamer, phím tắt &amp; AV1</sub>
    </td>
    <td align="center" valign="top" width="33%">
      <img src="web/assets/preview5.png" alt="Tab Thông tin" width="260" height="323"><br>
      <sub><b>6. Thông tin</b> — Báo lỗi GitHub, API Key AI &amp; cập nhật</sub>
    </td>
  </tr>
</table>

---

## Giới thiệu

**YouTube Customizer** là tiện ích mở rộng dạng Userscript chạy trên nền Tampermonkey / Violentmonkey, được thiết kế nhằm mang lại trải nghiệm xem YouTube gọn gàng, mượt mà và trực quan hơn. Sản phẩm được thiết kế và phát triển bởi Huy Vũ (@huyvu2512) với mục tiêu nghiên cứu chuyên sâu về cơ chế can thiệp DOM (DOM Manipulation), tối ưu hóa hiệu năng render trình phát và điều khiển tương tác trên nền tảng YouTube.

Phiên bản **v3.10.0** tự động ghi nhận phiên ngày mới và cộng chuỗi ngày hoạt động (Streak/DAU) ngay cả khi người dùng mở cùng một tab YouTube xuyên qua mốc 00:00. Xem [CHANGELOG.md](CHANGELOG.md) để biết chi tiết.

---

## Tính năng chính

- **Ánh sáng phòng (Ambilight)** - Tạo ánh sáng nền theo khung hình trên trang xem video thông thường. Tính năng mặc định tắt và không áp dụng trên Shorts.
- **Bảng cài đặt 5 tab** - Quản lý giao diện, bộ lọc, trình phát, tối ưu và thông tin; hỗ trợ chọn giao diện bằng tiếng Việt, tiếng Anh và các ngôn ngữ khác.
- **Ngôn ngữ giao diện** - Có 20 ngôn ngữ và chế độ tự động.
- **Tùy chỉnh lưới video** - Chọn 3, 4 hoặc 5 cột cho trang chủ và trang kênh.
- **Lọc nội dung** - Có thể ẩn Shorts, Playables, video hội viên, bài đăng cộng đồng, chủ đề khám phá, Mix/playlist, sản phẩm gắn thẻ, kết quả tìm kiếm được tài trợ và bỏ qua tài trợ (SponsorBlock).
- **Tùy chỉnh trình phát** - Có tùy chọn ẩn watermark, thẻ kết thúc và chú thích; đóng banner hoặc thông báo; tắt chia đoạn video; ẩn khung chat gốc và biểu tượng trong Live Chat.
- **Công cụ phát trực tiếp** - Mở khóa tua Live DVR và đồng bộ về thời gian thực bằng Auto Live Sync.
- **Live Chat Overlay** - Hiển thị tin nhắn dạng chạy ngang (Danmaku) hoặc trong khung nổi (Streamer), mặc định tự ẩn tin nhắn Nightbot và các chatbot tự động. Mặc định tắt.
- **Ưu tiên độ phân giải** - Chọn Tự động, Cao nhất, 1440p, 1080p hoặc 720p. Chất lượng cuối cùng còn phụ thuộc video và khả năng phát của YouTube.
- **Tùy chọn tối ưu** - Chế độ chỉ phát âm thanh hạ chất lượng xuống mức thấp nhất; các tùy chọn khác có thể giảm tải timer YouTube (CPU Tamer), chặn AV1, dọn DOM Live Chat hoặc đóng hộp thoại hỏi tiếp tục xem. Các tùy chọn này mặc định tắt.
- **Thông số phát video** - Bảng cài đặt có thể hiển thị FPS, thời lượng buffer, độ trễ phản hồi HTTP tới YouTube và tốc độ tải ước tính.
- **Phím tắt** - Khi bật, A/D tua lùi/tiến và S phát/tạm dừng khi con trỏ ở trên trình phát hoặc đang toàn màn hình; Numpad 4/6 tua 10 giây mỗi nhịp khi giữ phím, 5 phát/tạm dừng, 8/2 chỉnh âm lượng.
- **Khóa thời gian đã phát** - Chuẩn hóa hiển thị thời gian đã xem trên video thường; không áp dụng cho livestream.

---

## Công nghệ

| Thành phần | Công nghệ |
| :--- | :--- |
| Nền tảng | Userscript (Tampermonkey, Violentmonkey) |
| Ngôn ngữ | Vanilla JavaScript (ES6+, IIFE Bundle) |
| Kiểu dáng | Vanilla CSS3 |
| Đóng gói & Xây dựng | Node.js, esbuild |
| Xử lý DOM | Trusted Types và các hàm hỗ trợ chèn nội dung an toàn |
| Trình duyệt hỗ trợ | Các trình duyệt có hỗ trợ Tampermonkey hoặc userscript manager tương thích |

---

## Cấu trúc thư mục

`src` chứa mã nguồn được chia theo chức năng. `youtube_customizer.js` là bundle tạo bởi lệnh build.

```text
 youtube-customizer/
 ├── CHANGELOG.md
 ├── scripts/build.js
 ├── web/                      # Trang web giới thiệu, API (/api) & ảnh minh họa (web/assets/)
 ├── src/
 │   ├── chat.js              # Xuất các module chat
 │   ├── features.js          # Xuất các module tính năng và trình phát
 │   ├── ui.js                # Xuất các module giao diện
 │   ├── chat/                 # Live Chat Overlay
 │   ├── core/                 # Cấu hình, hằng số, đa ngôn ngữ và tiện ích
 │   ├── features/             # Bộ lọc, lưới video và quản lý chất lượng
 │   ├── optimization/         # Chế độ âm thanh, codec, chat GC và tự dừng
 │   ├── player/               # Ambilight và điều khiển trình phát
 │   ├── ui/                   # Bảng cài đặt và đo thông số
 │   ├── index.js
 │   └── styles.css
 ├── package.json
 ├── tampermonkey.user.js
 ├── youtube_customizer.js
 ├── README.md
 ├── README_EN.md
 ├── SECURITY.md
 └── LICENSE
```

### Đóng gói mã nguồn (Dành cho lập trình viên)

- Cài đặt thư viện: `npm install`
- Build bundle: `npm run build`
- Theo dõi và build khi source thay đổi: `npm run dev`

---

## Điều khiển video bằng bàn phím

| Phím | Chức năng | Điều kiện kích hoạt |
| :--- | :--- | :--- |
| **A / D** | Tua lùi / Tua tiến 10 giây | Chuột nằm trong player hoặc chế độ Fullscreen |
| **S** | Tạm dừng / Phát tiếp video | Chuột nằm trong player hoặc chế độ Fullscreen |
| **Numpad 4 / 6** | Tua lùi / Tua tiến 10 giây | Toàn cục (khi player đang hoạt động) |
| **Numpad 5** | Tạm dừng / Phát tiếp video | Toàn cục (khi player đang hoạt động) |
| **Numpad 8 / 2** | Tăng / Giảm âm lượng 5% | Toàn cục (hỗ trợ nhấn giữ phím) |
| **Numpad 1, 3, 7, 9** | Vô hiệu hóa (chống nhảy % video) | Toàn cục |

- **Tương thích bộ gõ tiếng Việt:** Phím A/S/D bắt mã phím vật lý `e.code` (`KeyA`, `KeyS`, `KeyD`), hoàn toàn không bị ảnh hưởng bởi Unikey / EVKey.
- **Chống gõ nhầm:** Tự động vô hiệu hóa phím tắt khi người dùng đang nhập văn bản trong ô tìm kiếm, viết bình luận hoặc khung chat trực tiếp.

---

## Hướng dẫn cài đặt Userscript

### Bước 1: Cài đặt tiện ích Tampermonkey

Cài đặt Tampermonkey từ cửa hàng tiện ích của trình duyệt:

[![Tải Tampermonkey](https://img.shields.io/badge/TẢI%20TIỆN%20ÍCH-TAMPERMONKEY-black?style=for-the-badge)](https://chromewebstore.google.com/detail/tampermonkey/dhdgffkkebhmkfjojejmpbldmpobfkfo)

> Dùng trình duyệt có hỗ trợ Tampermonkey hoặc userscript manager tương thích.

---

### Bước 2: Bật "Cho phép tập lệnh của người dùng" (Bắt buộc trên Chrome / Chromium)

Trên các trình duyệt nhân Chromium phiên bản mới chạy chuẩn Manifest V3, bạn **bắt buộc** phải kích hoạt quyền chạy Userscript cho Tampermonkey:

[![Bật Tập Lệnh Người Dùng](https://img.shields.io/badge/BẬT%20TẬP%20LỆNH-NGƯỜI%20DÙNG-1a73e8?style=for-the-badge)](chrome://extensions/?id=dhdgffkkebhmkfjojejmpbldmpobfkfo)

1. Nhấp vào nút trên hoặc sao chép đường dẫn sau dán vào thanh địa chỉ trình duyệt:
   ```text
   chrome://extensions/?id=dhdgffkkebhmkfjojejmpbldmpobfkfo
   ```
2. Tìm và gạt bật công tắc: **"Cho phép tập lệnh của người dùng"** (*"Allow user scripts"*).

---

### Bước 3: Cài đặt YouTube Customizer

#### Cách 1: Cài đặt trực tiếp từ GitHub (Khuyên dùng)

[![Cài đặt Script](https://img.shields.io/badge/CÀI%20ĐẶT-SCRIPT-2ea44f?style=for-the-badge)](https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/tampermonkey.user.js)

1. Nhấp vào nút **CÀI ĐẶT SCRIPT** ở trên (hoặc mở [liên kết tệp script trực tiếp](https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/tampermonkey.user.js)).
2. Tiện ích Tampermonkey sẽ tự động mở giao diện cài đặt, chọn **Install** (hoặc **Update** nếu đã cài bản cũ).
3. Mở YouTube hoặc tải lại trang (`F5`) để bắt đầu sử dụng.

#### Cách 2: Cài đặt thủ công bằng mã nguồn cục bộ

1. Mở bảng điều khiển Tampermonkey trên trình duyệt, chọn **Tạo script mới** (`+`).
2. Xóa toàn bộ nội dung mẫu có sẵn.
3. Mở tệp [`tampermonkey.user.js`](./tampermonkey.user.js), xóa dòng `@require ...`.
4. Sao chép toàn bộ nội dung từ tệp [`youtube_customizer.js`](./youtube_customizer.js) và dán tiếp nối vào bên dưới phần header metadata.
5. Nhấn tổ hợp phím `Ctrl + S` để lưu, sau đó tải lại YouTube.

---

## Tài liệu

| Tài liệu | Nội dung |
| :--- | :--- |
| [CHANGELOG.md](./CHANGELOG.md) | Lịch sử thay đổi theo phiên bản |
| [SECURITY.md](./SECURITY.md) | Chính sách bảo mật cho Userscript, an toàn dữ liệu và quy trình báo lỗi |
| [LICENSE](./LICENSE) | Giấy phép mã nguồn mở GNU GPL v3.0 |

---

## Tuyên bố miễn trừ trách nhiệm

Dự án này là một Userscript được phát triển hoàn toàn vì mục đích học tập, nghiên cứu về cơ chế can thiệp DOM và tối ưu hóa trải nghiệm người dùng cá nhân trên trình duyệt mang tính chất phi thương mại. Dự án không liên kết, không được tài trợ và không đại diện cho Google LLC hoặc YouTube. Tên gọi, logo "YouTube" và các nhãn hiệu liên quan thuộc quyền sở hữu của Google LLC.

Người sử dụng chịu trách nhiệm về việc cài đặt và sử dụng Userscript trên trình duyệt của mình. Tác giả hoàn toàn không chịu bất kỳ trách nhiệm nào liên quan đến việc sử dụng sai mục đích.

---

## Giấy phép

Mã nguồn được phát hành theo giấy phép [GNU General Public License v3.0 (GPL-3.0)](./LICENSE).
