# YOUTUBE CUSTOMIZER - QUY TẮC PHÁT TRIỂN & PHÁT HÀNH (WORKFLOW RULES)

## 1. QUẢN LÝ PHIÊN BẢN & BẮT BUỘC GHI CHANGELOG
- **Mặc định luôn nâng version mới (`+0.0.1`) cho mọi đợt fix / tính năng mới được đẩy lên:** Chỉ giữ nguyên version cũ khi người dùng yêu cầu rõ ràng dùng lại version cũ, và từ lượt kế tiếp lại tự động nâng version mới như mặc định.
- **Bắt buộc cập nhật `CHANGELOG.md` cho mọi thay đổi được đẩy lên (fix code, tối ưu, giao diện, giấy phép, README, workflow...):**
  - **Không ghi các thay đổi liên quan đến Web (`web/`, `api/`, `vercel.json`) vào `CHANGELOG.md`:** `CHANGELOG.md` chỉ ghi thay đổi của Userscript (`src/`, `youtube_customizer.js`, `tampermonkey.user.js`, tài liệu/cấu hình script).
  - Nếu chưa nâng version mới, bổ sung hoặc gộp gạch đầu dòng trực tiếp vào mục version hiện tại (`## vx.y.z — DD/MM/YYYY HH:MM`) và cập nhật mốc giờ nếu cần.
  - Mỗi gạch đầu dòng **bắt buộc trích dẫn link commit ở đầu dòng** theo mẫu chuẩn:
    `- **[shortsha](https://github.com/huyvu2512/youtube-customizer/commit/fullsha)** Câu ngắn gọn nêu thay đổi chính (khoảng 6–12 từ).`
  - Vì chỉ có mã SHA chính xác sau khi commit, thực hiện commit/push thay đổi trước rồi tạo commit bổ sung link commit vào `CHANGELOG.md` ngay sau đó.
  - **Không ghi thừa commit trung gian đã bị sửa đè:** Nếu một commit sau sửa lại/thay thế hoàn toàn điểm chưa ổn của commit trước trong cùng đợt, chỉ giữ gạch đầu dòng của commit hoàn chỉnh sau cùng.
- **Khi người dùng yêu cầu nâng version mới**, cập nhật đồng bộ cùng lúc:
  1. `package.json` -> `"version": "x.y.z"`
  2. `src/core/constants.js` -> `export const APP_VERSION = 'x.y.z';`
  3. `scripts/build.js` -> `// @version x.y.z`, `@description` và nhật ký Changelog (giới hạn 10 version gần nhất)
  4. `tampermonkey.user.js` -> Cập nhật `@version`, `@description`, query param `?v=x.y.z` ở `@require`, `@updateURL`, `@downloadURL`, và nhật ký Changelog (giới hạn 10 version gần nhất)
  5. `README.md` & `README_EN.md` -> Cập nhật badge version và đoạn giới thiệu phiên bản mới
  6. `CHANGELOG.md` -> Thêm mục `## vx.y.z — DD/MM/YYYY HH:MM` kèm gạch đầu dòng có trích dẫn commit
- Trước mỗi lần push, rà soát và cập nhật `README.md`, `README_EN.md` và `CHANGELOG.md` để tài liệu khớp với thay đổi được đẩy lên; mỗi gạch đầu dòng nêu ngắn gọn kết quả chính (khoảng 6–12 từ), không giải thích triển khai dài dòng.

## 2. QUY TRÌNH BUILD & DEPLOY CHUẨN
1. Nếu có sửa mã nguồn hoặc nâng version, chạy đóng gói và kiểm tra:
   `npm run build` && kiểm tra cú pháp `node -c youtube_customizer.js` && chạy test `npm test`
2. Rà soát `README.md`, `README_EN.md` và `CHANGELOG.md` để khớp với thay đổi chuẩn bị đẩy.
3. Commit và push lên GitHub nhánh `main`:
   `git add ...; git commit -m "..."; git push origin main`
4. Lấy mã SHA vừa push để gắn link commit vào `CHANGELOG.md`, sau đó commit và push `CHANGELOG.md` lên `main`.
5. Nếu có thay đổi `youtube_customizer.js`, xóa bộ nhớ đệm CDN jsDelivr:
   `node -e "fetch('https://purge.jsdelivr.net/gh/huyvu2512/youtube-customizer@main/youtube_customizer.js').then(r => r.json()).then(console.log)"`

## 3. NGUYÊN TẮC THIẾT KẾ & TỐI ƯU
- **Tối giản, thực dụng:** Không thêm các chi tiết màu mè, hiệu ứng rườm rà, tiêu đề thừa thãi khi không được yêu cầu.
- **Hiệu năng 0% CPU khi đóng bảng:** Dọn dẹp sạch sẽ các `setInterval`, `requestAnimationFrame` và listener khi panel đóng.
- **Khi người dùng yêu cầu chỉ phân tích ("từ từ hãng code nhé", "chỉ phân tích thôi"):** Chỉ phân tích và giải thích cặn kẽ, KHÔNG tự ý chỉnh sửa code trước khi có sự đồng ý.
