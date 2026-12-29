## v3.10.0 — 29/12/2026 22:15

- **[af636fd](https://github.com/huyvu2512/youtube-customizer/commit/af636fd26e4afcf44c44be383c958b72906d04b7)** Đặt tiếng Anh làm mặc định cho README và mô tả script, kèm bản địa hóa tiếng Việt.
- **[d543f57](https://github.com/huyvu2512/youtube-customizer/commit/d543f57efee9c6ce178781d26aecdde4c997da1a)** Chuyển phần đầu README sang HTML chuẩn để hiển thị đẹp trên Greasy Fork.
- **[a948a2b](https://github.com/huyvu2512/youtube-customizer/commit/a948a2b1a0c067c1fded7b0a7c45213c7c1bc344)** So khớp ngày phiên theo `batch.logDate` tránh rò request khi chạy test.
- **[816bd03](https://github.com/huyvu2512/youtube-customizer/commit/816bd0303ab9e18a0572f89669fe24540c04f024)** Tự động đồng bộ phiên ngày mới khi dùng YouTube xuyên qua mốc 00:00.

## v3.9.99 — 08/12/2026 23:43

- **[4d51979](https://github.com/huyvu2512/youtube-customizer/commit/4d5197950cd9d450b073c29ead29a2a220f17a1a)** Tự đo bề rộng thực tế từng câu để căn khung ra giữa rồi mới chạy chữ từ trái sang phải.

## v3.9.98 — 08/12/2026 23:31

- **[47ca691](https://github.com/huyvu2512/youtube-customizer/commit/47ca6917db0a4ec1bb02946d7d2fbc056bfb1374)** Khóa mép trái khung chạy chữ (width 68%, canh trái) chuẩn YouTube, hết giật ngang.

## v3.9.97 — 08/12/2026 23:14

- **[3c3b7b4](https://github.com/huyvu2512/youtube-customizer/commit/3c3b7b4c09d4ef74f1ed92bcd2359f663c5696cb)** Bổ sung hiệu ứng chạy chữ từng từ khớp âm thanh cho sub tự động (ASR) và sub trực tiếp.

## v3.9.96 — 08/12/2026 22:56

- **[47ba9d6](https://github.com/huyvu2512/youtube-customizer/commit/47ba9d6ae55e8628d1b6eb60b80acd8ad62dc78b)** Trượt êm từ dòng 1 sang dòng 2 rồi làm mới trang sau mỗi 2 dòng sub trực tiếp.

## v3.9.95 — 08/12/2026 22:45

- **[0a469f8](https://github.com/huyvu2512/youtube-customizer/commit/0a469f8fc866ea507856c50350dc2fc0363878aa)** Chuẩn hóa khung phụ đề rộng 88% tối đa 2 dòng và hiệu ứng trượt rollup 0.433s như YouTube.

## v3.9.94 — 08/12/2026 19:09

- **[3a36f31](https://github.com/huyvu2512/youtube-customizer/commit/3a36f31e978e0aa53194c91030e63fb0e1236c5d)** Chuyển sub trực tiếp Google sang dịch trọn câu và hàng đợi giữ nhịp đọc đều.

## v3.9.93 — 08/12/2026 18:50

- **[803a2f2](https://github.com/huyvu2512/youtube-customizer/commit/803a2f2b1b57ac6d85387f93c7b8c0e3bed08a7f)** Tận dụng sẵn dịch tự động YouTube (ASR) và cuộn 2 dòng mượt cho sub Google.

## v3.9.92 — 08/12/2026 18:00

- **[f7f0076](https://github.com/huyvu2512/youtube-customizer/commit/f7f007676e944aa59849855644232cec94a0b4f4)** Chọn nguồn sub Live YouTube/Google, sửa trễ sub live, gọn form báo lỗi và tăng cỡ logo.

## v3.9.91 — 08/12/2026 17:13

- **[a627e7e](https://github.com/huyvu2512/youtube-customizer/commit/a627e7e2f39b713c0bebe4518769a5445211b87d)** Cập nhật ảnh xem trước 6 tab cho README Việt và Anh.
- **[ad5a02b](https://github.com/huyvu2512/youtube-customizer/commit/ad5a02bb8215e95c5c1e52e83e1d5cf69d5ef159)** Thay logo mới, thêm form báo lỗi trực tiếp và đủ telemetry phụ đề/AI.

## v3.9.90 — 08/12/2026 01:54

- **[6f866e6](https://github.com/huyvu2512/youtube-customizer/commit/6f866e690b517509657690af0d01373d3fbcb7e5)** Chống trùng `session_start` và lọc bỏ các khóa cấu hình cũ.

## v3.9.89 — 08/12/2026 01:43

- **[85e8c03](https://github.com/huyvu2512/youtube-customizer/commit/85e8c034bd5a0de1e21df673304076598f7fde3c)** Chuyển đồng bộ telemetry sang `/api/sync` tránh adblock và tối ưu CORS đơn giản.

## v3.9.88 — 08/12/2026 01:10

- **[acbbc97](https://github.com/huyvu2512/youtube-customizer/commit/acbbc97dc090c45a1ea85b87c1e2c2482b37bb59)** Chuẩn hóa trường `null` và lấy tên/handle YouTube ngay lần đầu.

## v3.9.87 — 08/12/2026 00:55

- **[a2b9283](https://github.com/huyvu2512/youtube-customizer/commit/a2b9283d35b66c7715c682a5d1f5d329c712d141)** Chuyển toàn bộ request thu thập telemetry về endpoint `/api/collect`.

## v3.9.86 — 08/12/2026 00:49

- **[8c85a78](https://github.com/huyvu2512/youtube-customizer/commit/8c85a78f2091fc79d372fbda2dad7bd35a17c8fb)** Gỡ công tắc ẩn tên BXH khỏi Tab Thông tin.

## v3.9.85 — 08/12/2026 00:34

- **[3902e04](https://github.com/huyvu2512/youtube-customizer/commit/3902e04422097a90151e3c7e5f5173512716bb18)** Tích hợp thu thập telemetry Firebase Firestore (không nhúng API Key).
- **[7437331](https://github.com/huyvu2512/youtube-customizer/commit/74373312642e1ce1cb654a0cc4fd648d963081e9)** Gọn hóa biến `.env` build và bổ sung quy tắc `CHANGELOG.md`.

## v3.9.83 — 07/12/2026 23:37

- **[4b25ad4](https://github.com/huyvu2512/youtube-customizer/commit/4b25ad483ea4acce384e736366613df67f6d0de5)** Giữ trọn câu live 2 dòng, căn giữa 92% và tự ẩn khi im.

## v3.9.82 — 07/12/2026 23:32

- **[0fc39af](https://github.com/huyvu2512/youtube-customizer/commit/0fc39af73380350cbdb16ba30034f8b536e521d8)** Khôi phục nguyên cỡ chữ Danmaku chuẩn (18px / 25px).

## v3.9.81 — 07/12/2026 23:23

- **[9f8dc40](https://github.com/huyvu2512/youtube-customizer/commit/9f8dc40ce04cd3fc95f0b680adf2f31916b4536c)** Co giãn phụ đề 60fps và giữ tiến độ Danmaku khi zoom.

## v3.9.80 — 07/12/2026 22:58

- **[7758d42](https://github.com/huyvu2512/youtube-customizer/commit/7758d423d5c523e92feda5f7892a0bdce5354e9a)** Gọn hóa hàng nạp file phụ đề thành 1 dòng.

## v3.9.79 — 07/12/2026 22:44

- **[113b354](https://github.com/huyvu2512/youtube-customizer/commit/113b3547153a713e32d6e1939022b1b1f9bd3a35)** Nạp file phụ đề ngoài đa định dạng và đồng bộ nền YouTube.

## v3.9.78 — 07/12/2026 22:28

- **[a9dfba1](https://github.com/huyvu2512/youtube-customizer/commit/a9dfba179e71543eac397fc8555ab0b8b52da901)** Gỡ bỏ hoàn toàn tính năng lồng tiếng TTS & mã Worker.

## v3.9.77 — 07/12/2026 17:51

- **[3691c92](https://github.com/huyvu2512/youtube-customizer/commit/3691c92960e963db640806b48ad8b18be80ec3c6)** Tốc độ đọc thích ứng tối đa +0.5 câu sau, nhân setting.

## v3.9.76 — 07/12/2026 17:40

- **[0910c0b](https://github.com/huyvu2512/youtube-customizer/commit/0910c0bcb6a05be40c7fe967062751fcaee7c0a5)** Làm mờ Kiểu hiển thị & Lồng tiếng, lọc giọng theo CC.

## v3.9.75 — 07/12/2026 17:34

- **[a717238](https://github.com/huyvu2512/youtube-customizer/commit/a71723827a7c61116df2ee30c428c458a341a538)** Hiện nút Nghe & Dịch trực tiếp, tự ẩn lỗi sau 3s.

## v3.9.74 — 07/12/2026 17:30

- **[d2c93a3](https://github.com/huyvu2512/youtube-customizer/commit/d2c93a34fc0fa88ba55b451c750c6e9878ee93b0)** Nạp TTS lô 30 câu, ưu tiên phát ngay khi đổi giọng.

## v3.9.73 — 07/12/2026 17:23

- **[889a915](https://github.com/huyvu2512/youtube-customizer/commit/889a915175fff5e44be7ccc68e1b2e23f744de27)** Dịch live không CC qua Chrome SpeechRecognition, làm mờ trình duyệt cũ.

## v3.9.72 — 07/12/2026 16:58

- **[279932c](https://github.com/huyvu2512/youtube-customizer/commit/279932cfad9f6daf31a9711d75969ec5d938b5f3)** Thêm chỉnh Tốc độ đọc TTS 1.0x–1.6x, không tự chậm câu.

## v3.9.71 — 07/12/2026 16:47

- **[00fe77b](https://github.com/huyvu2512/youtube-customizer/commit/00fe77b7f57fcf7dbd78bf5d961e74801efdea41)** Nạp trước TTS cuốn chiếu 10 câu, giữ một giọng đồng nhất.

## v3.9.70 — 07/12/2026 16:16

- **[bbeaef5](https://github.com/huyvu2512/youtube-customizer/commit/bbeaef5c2e27c230ce32027823fff471170db9e9)** Sửa trễ lồng tiếng TTS (gộp prefetch 5 câu, đọc sớm 250ms, tự bắt kịp & tua tức thì) và luôn dịch trọn từ `00:00`.

## v3.9.69 — 07/12/2026 16:11

- **[394852e](https://github.com/huyvu2512/youtube-customizer/commit/394852ea51f503c72ff0be6f8b74d88f8fbbe65e)** Thêm icon quả địa cầu cho `Ngôn ngữ` và đổi tiêu đề `Cấu hình API` (đủ 20 ngôn ngữ).

## v3.9.68 — 07/12/2026 16:05

- **[29944d7](https://github.com/huyvu2512/youtube-customizer/commit/29944d79bec5f9844b8d57978b69458a34e5103f)** Triển khai Cloudflare Worker `youtube-customizer` Edge Neural TTS (`Hoài My`, `Nam Minh` & 15 ngôn ngữ) mặc định.

## v3.9.67 — 07/12/2026 15:38

- **[cab74c0](https://github.com/huyvu2512/youtube-customizer/commit/cab74c0a5186b23ebc61818171f830f00b75fd6a)** Tối giản thẻ `API`, rút gọn `Ngôn ngữ` và dịch đủ Tab Phụ đề, API, `Tự động` sang 20 ngôn ngữ.

## v3.9.66 — 07/12/2026 15:27

- **[e72a611](https://github.com/huyvu2512/youtube-customizer/commit/e72a6111b63c886b17fee53155868cd4a4505c76)** Đưa Tab Phụ đề lên #2, thêm AI API (Gemini/OpenAI/Custom) dịch ngữ cảnh, dọn rác sub và lồng tiếng AI.

## v3.9.65 — 07/12/2026 15:15

- **[fcc8968](https://github.com/huyvu2512/youtube-customizer/commit/fcc8968ee2b7fe01934ea29345e63f5a27243e32)** Đổi sang giọng Google Tiếng Việt chuẩn, tự căn tốc độ theo timeline/YouTube, đồng bộ âm lượng và mặc định 50%.

## v3.9.64 — 07/12/2026 14:54

- **[676640a](https://github.com/huyvu2512/youtube-customizer/commit/676640a66ff7607340d9078fb9eddadc6e9a1c92)** Sửa vòng lặp hủy câu TTS gây mất tiếng, tải trước 3 câu và chuẩn hóa `Âm thanh gốc`.

## v3.9.63 — 07/12/2026 14:49

- **[8f84baf](https://github.com/huyvu2512/youtube-customizer/commit/8f84bafa74bd7e1e1a37b1787ce77a2e4af15d15)** Sửa đóng chuẩn menu nổi khi chuyển tab/click ngoài và đồng bộ dropdown Tab Phụ đề.

## v3.9.62 — 07/12/2026 14:42

- **[dd8bc37](https://github.com/huyvu2512/youtube-customizer/commit/dd8bc375f1b8884ff8249a508d143d06212dfbaa)** Sửa mất tiếng TTS bằng giọng TikTok Nam/Nữ, hạ âm lượng player, đọc CC gốc và giãn menu ngôn ngữ.

## v3.9.61 — 07/12/2026 14:31

- **[64683a3](https://github.com/huyvu2512/youtube-customizer/commit/64683a3e7e77ae7f1a19b0a407abc65300540f83)** Thêm giọng đọc Google Tiếng Việt miễn phí và lọc chặt giọng theo ngôn ngữ đang chọn.

## v3.9.60 — 07/12/2026 14:15

- **[4545c3f](https://github.com/huyvu2512/youtube-customizer/commit/4545c3f70b1567d00eb35a7e7f7d3864ccb7dbe0)** Gộp trạng thái vào nút Dịch, rút gọn `Tự động` và cân đối cỡ chữ Song ngữ.

## v3.9.59 — 07/12/2026 14:07

- **[99a4b77](https://github.com/huyvu2512/youtube-customizer/commit/99a4b772f32ca67d26775c18b52238e89498df41)** Sửa khung phụ đề bị ép thành gạch dọc 1px và nhân bản trọn URL `/api/timedtext`.

## v3.9.58 — 07/12/2026 13:58

- **[640444a](https://github.com/huyvu2512/youtube-customizer/commit/640444a0cdd4d9ca39c6f3be6bc9b565afc58e51)** Dùng lại khung chọn mặc định Tab Phụ đề và khóa mở danh sách khi chỉ có 1 mục.

## v3.9.57 — 07/12/2026 13:52

- **[fd7671f](https://github.com/huyvu2512/youtube-customizer/commit/fd7671f05df61fa3953ff3459ae67b3ebb0fb4ac)** Sửa phụ đề dịch tịt sau 1–2 dòng, ưu tiên sub chủ kênh và đồng bộ dropdown Tab Phụ đề.

## v3.9.56 — 07/12/2026 13:41

- **[ace0bfb](https://github.com/huyvu2512/youtube-customizer/commit/ace0bfba23e06f1ce8942932bceedba31f41e733)** Tự đồng bộ nạp tin nhắn khi bấm icon mở khung Live Chat Replay gốc bị trống.

## v3.9.55 — 07/12/2026 13:32

- **[29b2013](https://github.com/huyvu2512/youtube-customizer/commit/29b20137b63dc80bcf8e46f4f06c79ba3c0e7fb5)** Dùng `playerSeekContinuationData`, lọc tin mốc `0:00` và chặn trùng luồng khi tua Live cũ.

## v3.9.54 — 07/12/2026 11:56

- **[4c3d81e](https://github.com/huyvu2512/youtube-customizer/commit/4c3d81e977359bcf988bcd6df7a3fe87f0c9d355)** Không ẩn bài đăng cộng đồng khi xem tab Bài đăng (`/posts`, `/community`) của kênh.

## v3.9.53 — 06/12/2026 00:44

- **[14e5bc1](https://github.com/huyvu2512/youtube-customizer/commit/14e5bc1c035f65eaaf91f1f070d52a62d0c506a7)** Phát hành v3.9.53 đồng bộ cấu hình Userscript và quy tắc nâng phiên bản.
- **[f1a6801](https://github.com/huyvu2512/youtube-customizer/commit/f1a6801770687d8997cd220daea8d32911396276)** Thêm Tab Phụ đề dịch trọn bộ vượt giới hạn 6h, dịch Live và lồng tiếng TTS.

## v3.9.52 — 05/12/2026 23:10

- **[c835d34](https://github.com/huyvu2512/youtube-customizer/commit/c835d34eacbf6bdf0bd494caa62c2830e099cf6b)** Sửa khung đen Bình luận và chặn tự tắt Live Chat gốc sau 1s khi Fullscreen.

## v3.9.51 — 05/12/2026 22:56

- **[15bba46](https://github.com/huyvu2512/youtube-customizer/commit/15bba4630f7bf3ee605b1f1ce824ee5443e8cba4)** Chạy ngầm Live Chat Replay bằng InnerTube API, giảm lag rõ rệt.
- **[15bba46](https://github.com/huyvu2512/youtube-customizer/commit/15bba4630f7bf3ee605b1f1ce824ee5443e8cba4)** Tách hẳn overlay khỏi giao diện chat gốc và sửa vỡ Bình luận Fullscreen.

## v3.9.50 — 05/12/2026 14:12

- **[d98b106](https://github.com/huyvu2512/youtube-customizer/commit/d98b1065d99d4bf8ea2ae262ac8e90cb8b92bc59)** Sửa lỗi ẩn nhầm Bình luận và panel phải khi phóng to toàn màn hình.

## v3.9.49 — 05/12/2026 13:36

- **[e143a60](https://github.com/huyvu2512/youtube-customizer/commit/e143a60d790ace1c29016dbc0da0441cec641403)** Nâng phiên bản v3.9.49 đồng bộ cấu hình Userscript và tài liệu.
- **[d75eb4c](https://github.com/huyvu2512/youtube-customizer/commit/d75eb4ca1d1f65e49a1fc6a000076fc06368a585)** Mở lại chuẩn Live Chat Replay khi khung chat gốc đang đóng.
- **[d75eb4c](https://github.com/huyvu2512/youtube-customizer/commit/d75eb4ca1d1f65e49a1fc6a000076fc06368a585)** Cân đối cỡ chữ Chế độ Chỉ Âm Thanh theo kích thước trình phát.

## v3.9.48 — 05/12/2026 00:46

- **[7a16320](https://github.com/huyvu2512/youtube-customizer/commit/7a16320c4bfbe68914ebd6cb058fff8c577efba3)** Tự tắt đúng khung trò chuyện live cũ và cho mở lại thủ công.
- **[7a16320](https://github.com/huyvu2512/youtube-customizer/commit/7a16320c4bfbe68914ebd6cb058fff8c577efba3)** Làm mới hàng đợi Live Chat Ngang/Nổi ngay khi tua video phát lại.

## v3.9.47 — 05/12/2026 00:21

- **[52ee1bd](https://github.com/huyvu2512/youtube-customizer/commit/52ee1bd1372bba439f32ce8e73ceb5a738e8edbe)** Nạp sớm độ phân giải đã lưu và giữ mốc `0s` khi khởi động video.
- **[52ee1bd](https://github.com/huyvu2512/youtube-customizer/commit/52ee1bd1372bba439f32ce8e73ceb5a738e8edbe)** Tô vạch vàng SponsorBlock trên thanh tua, chỉ bỏ qua `sponsor` và tắt thông báo đáy.
- **[c59e775](https://github.com/huyvu2512/youtube-customizer/commit/c59e775acc5fe0a67a70e45f265118b37bb85c63)** Khóa Live Chat khi live cũ tắt trò chuyện và đồng bộ v3.9.47.
- **[c59e775](https://github.com/huyvu2512/youtube-customizer/commit/c59e775acc5fe0a67a70e45f265118b37bb85c63)** Sửa giật lag bằng khung ngầm 360×420 và cắt vòng lặp dò chat.
- **[c59e775](https://github.com/huyvu2512/youtube-customizer/commit/c59e775acc5fe0a67a70e45f265118b37bb85c63)** Hỗ trợ chuẩn phát lại công chiếu và phát trực tiếp sắp diễn ra.

## v3.9.46 — 04/12/2026 23:45

- **[548ce69](https://github.com/huyvu2512/youtube-customizer/commit/548ce690723de017134292bfaae2ccde735643f8)** Phát hành v3.9.46 đồng bộ tài liệu và cấu hình Userscript.
- **[2007d05](https://github.com/huyvu2512/youtube-customizer/commit/2007d05edf450358f26954ccba145f2160c337f2)** Tự động F5 YouTube đáng tin cậy khi cập nhật Tampermonkey quay lại.
- **[0d7d017](https://github.com/huyvu2512/youtube-customizer/commit/0d7d01748d7806603f860bdb608b5bf097f3d3d1)** Khắc phục nhảy về đầu khi vào Live DVR và Auto Live Sync.
- **[0d7d017](https://github.com/huyvu2512/youtube-customizer/commit/0d7d01748d7806603f860bdb608b5bf097f3d3d1)** Chạy ngầm Live Chat Replay ổn định và xóa khoảng đen khi phóng to.
- **[0d7d017](https://github.com/huyvu2512/youtube-customizer/commit/0d7d01748d7806603f860bdb608b5bf097f3d3d1)** Chuẩn hóa timer gốc, hỗ trợ URL `/live/` và hoàn thiện bản dịch UI.

## v3.9.45 — 03/12/2026 07:12

- **[4f3d266](https://github.com/huyvu2512/youtube-customizer/commit/4f3d266848de0d3035354011ec3d3cf7a613d3cb)** Chuyển **Tắt chia đoạn video** sang tab Trình phát, **SponsorBlock** sang tab Lọc và nâng v3.9.45.

## v3.9.44 — 02/12/2026 22:58

- **[dd09e02](https://github.com/huyvu2512/youtube-customizer/commit/dd09e0294a04e70d3262054612ede0ae9bc877b0)** Nâng phiên bản lên v3.9.44 và đồng bộ tài liệu cùng cấu hình phát hành.

## v3.9.43 — 02/12/2026 22:02

- **[402e3fd](https://github.com/huyvu2512/youtube-customizer/commit/402e3fdfcaa6ef73d0a2121003a431af5d2c4ba9)** Bổ sung SponsorBlock ẩn danh qua `timeupdate`, hỗ trợ bỏ qua và tắt tiếng.
- **[402e3fd](https://github.com/huyvu2512/youtube-customizer/commit/402e3fdfcaa6ef73d0a2121003a431af5d2c4ba9)** Thêm tùy chọn CPU Tamer gom timer theo frame và cô lập timer nội bộ.
- **[402e3fd](https://github.com/huyvu2512/youtube-customizer/commit/402e3fdfcaa6ef73d0a2121003a431af5d2c4ba9)** Dọn `.innerHTML`, bổ sung bản dịch còn thiếu và khử chồng timer chuyển video.
- **[6d9e076](https://github.com/huyvu2512/youtube-customizer/commit/6d9e076812ffcab87b518159b9bb35b109dbd091)** Rút gọn chú thích tab Tối ưu thành một dòng cho cân lưới ảnh 2×2.
- **[ce29834](https://github.com/huyvu2512/youtube-customizer/commit/ce29834eddb72d2aaea3ae72fced17bd9e4607ba)** Đồng bộ phiên bản v3.9.43, cập nhật quy tắc `AGENTS.md` và bổ sung link commit từ v3.9.35.
- **[03cdbd7](https://github.com/huyvu2512/youtube-customizer/commit/03cdbd7b5105e200f60f9d17a224a67702a292ff)** Căn thẳng hàng trên và khóa kích thước đồng nhất cho lưới ảnh 2×2.
- **[b417291](https://github.com/huyvu2512/youtube-customizer/commit/b417291edc19a7a3184e1f10d81482aa8e04bd7d)** Chuyển giấy phép dự án từ MIT sang GNU GPL-3.0.
- **[7eb03fa](https://github.com/huyvu2512/youtube-customizer/commit/7eb03fa89b9d6817265b5e8d89f2f664fe32d881)** Cắt đều 4 ảnh xem trước và chuyển thư viện README sang lưới 2×2.

## v3.9.42 — 17/11/2026 21:24

- **[889ed05](https://github.com/huyvu2512/youtube-customizer/commit/889ed05b669a25f1e144bb358750b3cd3b19e951)** Mặc định ẩn tin nhắn Nightbot và chatbot phổ biến trên Live Chat Ngang/Nổi.
- **[889ed05](https://github.com/huyvu2512/youtube-customizer/commit/889ed05b669a25f1e144bb358750b3cd3b19e951)** Bổ sung lọc thêm bot kiểm duyệt viên tùy chỉnh trước khi đưa lên overlay video.

## v3.9.41 — 17/11/2026 11:43

- **[96b063a](https://github.com/huyvu2512/youtube-customizer/commit/96b063a2a677cce661b71ab1543863bf034b2e99)** Gộp sóng heatmap chia đoạn thành một đường liền mạch ngay khi bật.
- **[96b063a](https://github.com/huyvu2512/youtube-customizer/commit/96b063a2a677cce661b71ab1543863bf034b2e99)** Tắt nổi bật đoạn chapter, nhảy sóng heatmap và viền snap lúc di chuột.
- **[96b063a](https://github.com/huyvu2512/youtube-customizer/commit/96b063a2a677cce661b71ab1543863bf034b2e99)** Lọc key chapter trong `loadMarkersCommand` và bảo toàn heatmap đi kèm chapter.

## v3.9.40 — 17/11/2026 11:21

- **[011b85e](https://github.com/huyvu2512/youtube-customizer/commit/011b85e0d2c459724ceca66f5eb038f26e9f3cd3)** Thêm tùy chọn **Tắt chia đoạn video** dưới **Chặn tự dừng video** trong tab Tối ưu.
- **[011b85e](https://github.com/huyvu2512/youtube-customizer/commit/011b85e0d2c459724ceca66f5eb038f26e9f3cd3)** Gỡ dữ liệu chapter Watch để gộp thanh thời gian thành một đoạn liền mạch.
- **[011b85e](https://github.com/huyvu2512/youtube-customizer/commit/011b85e0d2c459724ceca66f5eb038f26e9f3cd3)** Ẩn nhãn tên chapter và nối kín khe hở thanh tiến trình ngay khi bật.

## v3.9.39 — 17/11/2026 11:08

- **[5b209df](https://github.com/huyvu2512/youtube-customizer/commit/5b209df964f806eee545afa1ed09ceb5c77c0159)** Lọc O(1) mutation của heatmap/chapter trước khi duyệt cây DOM trên Watch.
- **[5b209df](https://github.com/huyvu2512/youtube-customizer/commit/5b209df964f806eee545afa1ed09ceb5c77c0159)** Thu hẹp bộ lọc `#secondary` về `#related` và `#playlist`, bỏ qua `#panels`.
- **[5b209df](https://github.com/huyvu2512/youtube-customizer/commit/5b209df964f806eee545afa1ed09ceb5c77c0159)** Giảm lấy mẫu Ambilight về 1 lần/tick và bỏ CSS `filter` nền phóng to.

## v3.9.38 — 15/11/2026 22:21

- **[a95023f](https://github.com/huyvu2512/youtube-customizer/commit/a95023f4d7ba9c8f79e68f02fa987d79ca47d1f3)** Ngăn lọc nhầm video nhạc đơn kèm `list=RD` trên tab Âm nhạc.
- **[a95023f](https://github.com/huyvu2512/youtube-customizer/commit/a95023f4d7ba9c8f79e68f02fa987d79ca47d1f3)** Ẩn gọn shelf rỗng khi mọi thẻ bên trong đã bị lọc.
- **[a95023f](https://github.com/huyvu2512/youtube-customizer/commit/a95023f4d7ba9c8f79e68f02fa987d79ca47d1f3)** Loại thẻ dọc slim khỏi quy tắc ép rộng 4 cột của lưới chính.

## v3.9.37 — 15/11/2026 21:18

- **[5730b9a](https://github.com/huyvu2512/youtube-customizer/commit/5730b9a95828e70ac3d8aa3f276040477b84d8e7)** Khắc phục lỗi lưới Trang chủ thưa cột khi bấm logo YouTube.
- **[5730b9a](https://github.com/huyvu2512/youtube-customizer/commit/5730b9a95828e70ac3d8aa3f276040477b84d8e7)** Quét lại thẻ tái sử dụng và đợi dữ liệu con trước khi khóa lọc.
- **[5730b9a](https://github.com/huyvu2512/youtube-customizer/commit/5730b9a95828e70ac3d8aa3f276040477b84d8e7)** Ẩn đồng bộ vỏ ngoài thẻ quảng cáo, Shorts, Mix, Hội viên và khảo sát.

## v3.9.36 — 14/11/2026 23:05

- **[9f881c2](https://github.com/huyvu2512/youtube-customizer/commit/9f881c2c816f8d6b1565d9d59e2a0ad9d1dea7ba)** Gỡ toàn bộ `:has()` CSS, scoping lưới và `content-visibility` bình luận.
- **[9f881c2](https://github.com/huyvu2512/youtube-customizer/commit/9f881c2c816f8d6b1565d9d59e2a0ad9d1dea7ba)** Ngắt observer/interval logo, feed và promo ngoài vùng cần thiết trên trang xem.
- **[9f881c2](https://github.com/huyvu2512/youtube-customizer/commit/9f881c2c816f8d6b1565d9d59e2a0ad9d1dea7ba)** Khử shader CSS blur/mask Ambilight và giữ hardware overlay khi phóng to.

## v3.9.35 — 14/11/2026 22:22

- **[56cff50](https://github.com/huyvu2512/youtube-customizer/commit/56cff50493367ef7096b756ddea64c3deda1e5e0)** Tắt nền mờ letterbox khi tỷ lệ khung hình đã khớp.
- **[56cff50](https://github.com/huyvu2512/youtube-customizer/commit/56cff50493367ef7096b756ddea64c3deda1e5e0)** Bỏ qua mutation nội bộ trình phát và giảm tải CSS blur.
- **[56cff50](https://github.com/huyvu2512/youtube-customizer/commit/56cff50493367ef7096b756ddea64c3deda1e5e0)** Dừng luồng Ambilight, container chat thừa và tua phím quá dày.

## v3.9.34 — 29/10/2026 23:39

- **[2e7f1a1](https://github.com/huyvu2512/youtube-customizer/commit/2e7f1a1c7f4749ab9e176a5f5f96f11abc390d80)** Giữ chất lượng ban đầu đến khi chọn mức khác trong menu YouTube.

## v3.9.33 — 29/10/2026 23:32

- **[56c1c3d](https://github.com/huyvu2512/youtube-customizer/commit/56c1c3d9cf63c5e0dbede10ceccbe1cc2c829155)** Áp chất lượng ban đầu rồi cho phép đổi thủ công trong YouTube.

## v3.9.32 — 29/10/2026 23:08

- **[207eaf1](https://github.com/huyvu2512/youtube-customizer/commit/207eaf196d5ce6e6897582c0c378a7a4442ee54c)** Phủ khoảng đen khi phóng to mà không cắt khung hình.

# Lịch sử thay đổi

## v3.9.31 — 29/10/2026 22:49

- **[bd71ac6](https://github.com/huyvu2512/youtube-customizer/commit/bd71ac6)** Nhận diện Replay từ cấu trúc YouTube, không phụ thuộc ngôn ngữ.

## v3.9.30 — 29/10/2026 22:45

- **[b4fc94c](https://github.com/huyvu2512/youtube-customizer/commit/b4fc94c)** Khôi phục chất lượng thích ứng khi chọn Tự động trong menu.

## v3.9.29 — 29/10/2026 22:42

- **[7cef95e](https://github.com/huyvu2512/youtube-customizer/commit/7cef95e)** Bấm nút Replay gốc để khởi tạo iframe chat đang ẩn.

## v3.9.28 — 29/10/2026 22:35

- **[5b2e360](https://github.com/huyvu2512/youtube-customizer/commit/5b2e360)** Tự mở bảng điều khiển để khởi tạo Live Chat Replay.
- **[5b2e360](https://github.com/huyvu2512/youtube-customizer/commit/5b2e360)** Ẩn khung chat gốc khi phóng to nhưng giữ iframe chạy.
- **[5b2e360](https://github.com/huyvu2512/youtube-customizer/commit/5b2e360)** Làm mờ và khóa tùy chọn Live Chat khi video không hỗ trợ.

## v3.9.27 — 29/10/2026 22:21

- **[3c2a951](https://github.com/huyvu2512/youtube-customizer/commit/3c2a951)** Chỉ áp độ phân giải ưu tiên một lần sau khi video tải đủ dữ liệu.
- **[3c2a951](https://github.com/huyvu2512/youtube-customizer/commit/3c2a951)** Dùng khung chat gốc cho Live Chat Replay, tránh tạo iframe nền trùng.
- **[3c2a951](https://github.com/huyvu2512/youtube-customizer/commit/3c2a951)** Ẩn tùy chọn Live Chat khi video không có khung trò chuyện.

## v3.9.26 — 26/10/2026 16:52

- **[2be26af](https://github.com/huyvu2512/youtube-customizer/commit/2be26af01729b3fd1aae12970f4287f9f0fa2388)** Chỉ mở trang cập nhật sau yêu cầu; bỏ F5 tự động.

## v3.9.25 — 26/10/2026 16:39

- **[d84cbe1](https://github.com/huyvu2512/youtube-customizer/commit/d84cbe1cc704f02112ebc5104f1e07fb9876e416)** Giữ xử lý bấm gốc của YouTube trong Chế độ Chỉ Âm Thanh.

## v3.9.24 — 26/10/2026 16:25

- **[b209b4a](https://github.com/huyvu2512/youtube-customizer/commit/b209b4a2755eda2e31fe364f26c7019bf89dad3a)** Bổ sung bấm phát/tạm dừng trong Chế độ Chỉ Âm Thanh.
- **[b209b4a](https://github.com/huyvu2512/youtube-customizer/commit/b209b4a2755eda2e31fe364f26c7019bf89dad3a)** Ép chất lượng thấp nhất và khôi phục mức ưu tiên khi tắt.

## v3.9.23 — 26/10/2026 15:03

- **[fa1954e](https://github.com/huyvu2512/youtube-customizer/commit/fa1954e68b40b376593e64e22c4f770f94ce0a84)** Tăng tốc tua khi giữ Numpad 4/6 theo nhịp phím.
- **[fa1954e](https://github.com/huyvu2512/youtube-customizer/commit/fa1954e68b40b376593e64e22c4f770f94ce0a84)** Sửa nhận diện iframe Live Chat để tin nhắn tiếp tục chạy ngầm.

## v3.9.22 — 26/10/2026 14:37

- **[be9757c](https://github.com/huyvu2512/youtube-customizer/commit/be9757cbb37f06d55b01d3ac844f419028762c14)** Tăng tốc tua khi giữ Numpad 4/6.
- **[be9757c](https://github.com/huyvu2512/youtube-customizer/commit/be9757cbb37f06d55b01d3ac844f419028762c14)** Khôi phục kết nối Live Chat nền.

## v3.9.21 — 19/10/2026 21:58

- **[db9069c](https://github.com/huyvu2512/youtube-customizer/commit/db9069c0d3811e9f1a04ec78621e25e98f79fbc9)** Khôi phục trạng thái ổn định từ v3.9.19 (hủy bỏ tính năng xem trước Live Stream theo yêu cầu).
- **[6a9c5c4](https://github.com/huyvu2512/youtube-customizer/commit/6a9c5c4d9ef8d7e541abdd52eee47636dda9d0d8)** Cập nhật quy tắc phát triển trong `AGENTS.md`, bổ sung `CHANGELOG.md` vào danh sách tệp bắt buộc đồng bộ phiên bản.

## v3.9.20 — 19/10/2026 21:45

- **[410f6a5](https://github.com/huyvu2512/youtube-customizer/commit/410f6a54aa633b065e478845477d22546a6fb635)** Thử nghiệm tính năng ảnh xem trước Live Stream thời gian thực (360p) với cơ chế Sliding Window tối đa 5 thẻ hiển thị.

## v3.9.19 — 19/10/2026 17:53

- **[8dc8707](https://github.com/huyvu2512/youtube-customizer/commit/8dc8707a59cb59946b6066069d13aecdb626663d)** Tách lịch sử đầy đủ thành tài liệu Markdown dễ đọc và giới hạn nhật ký nhúng trong Tampermonkey ở 10 phiên bản gần nhất.

## v3.9.18 — 19/10/2026 17:37

- **[31fa0bb](https://github.com/huyvu2512/youtube-customizer/commit/31fa0bb252c2bcdbcbb5c8594dc6250ccc8dc73c)** Gỡ huy hiệu ngôi sao khỏi mục Ánh sáng phòng (Ambilight).

## v3.9.17 — 19/10/2026 17:34

- **[7bc317c](https://github.com/huyvu2512/youtube-customizer/commit/7bc317c7be4910c5cbf5609904af508fcd90597e)** Thay emoji ngôi sao bằng biểu tượng SVG riêng và bỏ hiệu ứng nhấp nháy.

## v3.9.16 — 19/10/2026 17:30

- **[d72dcda](https://github.com/huyvu2512/youtube-customizer/commit/d72dcdafcd98112a31fe1032ee43f1b193ecf7f5)** Thay ảnh xem trước trong README.
- **[ad3dc37](https://github.com/huyvu2512/youtube-customizer/commit/ad3dc371115cdd0794b08e18a8f1692e5a702cb9)** Gỡ thử nghiệm ánh sáng trên thanh cuộn, gồm canvas/CSS và các cập nhật theo khung hình, thao tác cuộn.

## v3.9.15 — 19/10/2026 17:15

- **[f65a242](https://github.com/huyvu2512/youtube-customizer/commit/f65a24298b0bfd56306fcc00b32ab9af30fd2f3e)** Chỉnh bộ chọn để hiệu ứng chỉ tác động đến thanh cuộn của trang YouTube.

## v3.9.14 — 19/10/2026 17:10

- **[683495f](https://github.com/huyvu2512/youtube-customizer/commit/683495fa9a20418532f89dad336a8b356fd74c8f)** Tắt Ambilight ở Shorts để giữ bố cục và thanh cuộn Shorts nguyên bản; video thường vẫn dùng được.

## v3.9.13 — 19/10/2026 17:05

- **[57c2b17](https://github.com/huyvu2512/youtube-customizer/commit/57c2b174f4380b1258af6978981a30af9edac425)** Thử làm trong rãnh thanh cuộn của Shorts khi bật Ambilight, đồng thời giữ núm cuộn dễ nhìn.

## v3.9.12 — 19/10/2026 17:03

- **[bb4ab3a](https://github.com/huyvu2512/youtube-customizer/commit/bb4ab3a27e5ee3f45db13e3f0784b8ca56ed1f51)** Mở rộng vùng Ambilight Shorts để phủ phần nền điện ảnh phía sau video.

## v3.9.11 — 19/10/2026 16:55

- **[37d8e1e](https://github.com/huyvu2512/youtube-customizer/commit/37d8e1e18fb0c4f2e2ba2b78ec2b5ef1126def09)** Giữ thứ tự xếp lớp Shorts, tránh thay đổi bố cục khi bật Ambilight.
- **[d5ef605](https://github.com/huyvu2512/youtube-customizer/commit/d5ef6055088f642a808a440faac034f6fd941ced)** Sửa bố cục Shorts khi bật Ambilight để nội dung không bị xô lệch.

## v3.9.10 — 19/10/2026 16:47

- **[9818750](https://github.com/huyvu2512/youtube-customizer/commit/981875098ddd3123f3d206d8a4c045dcc77633a9)** Giới hạn quầng Ambilight quanh player Shorts, không kéo dải màu ngang toàn trang.

## v3.9.9 — 19/10/2026 16:41

- **[d83cf08](https://github.com/huyvu2512/youtube-customizer/commit/d83cf08e1fdda15110725e2786e7ca8293764e34)** Thêm Ambilight cho Shorts và thử hòa hiệu ứng vào vùng thanh cuộn.

## v3.9.8 — 19/10/2026 16:29

- **[aca8c42](https://github.com/huyvu2512/youtube-customizer/commit/aca8c42a2078150625960fd9f1bd20cd60b24e15)** Thử làm ánh sáng Ambilight xuyên qua rãnh thanh cuộn.

## v3.9.7 — 19/10/2026 16:27

- **[128cf9b](https://github.com/huyvu2512/youtube-customizer/commit/128cf9b7862e0d52eccfaa1854907bd63f904884)** Căn Ambilight theo phần video thực sự hiển thị, xử lý đúng tỷ lệ video dọc/ngang.

## v3.9.6 — 19/10/2026 15:43

- **[6e38772](https://github.com/huyvu2512/youtube-customizer/commit/6e38772f25adc7e647cd85b2853ff0e8a905d4ed)** Giảm độ trễ tự đồng bộ phát trực tiếp và hiện tượng khựng khi tua.

## v3.9.5 — 19/10/2026 15:16

- **[b88143a](https://github.com/huyvu2512/youtube-customizer/commit/b88143a0f7baef4bc3cb26cc3708d895373ac4fb)** Áp dụng lại độ phân giải đã chọn sau khi YouTube điều hướng sang video khác.

## v3.9.4 — 19/10/2026 15:00

- **[9d52ce8](https://github.com/huyvu2512/youtube-customizer/commit/9d52ce84095e7ce5d835e886c619c258cfa98cca)** Chuẩn hóa cách đo FPS, bộ đệm video và độ trễ mạng.

## v3.9.3 — 19/10/2026 14:49

- **[0d42610](https://github.com/huyvu2512/youtube-customizer/commit/0d42610de20da4253f7525312b579f35edacee63)** Tối ưu tác vụ nền, lọc thay đổi DOM và giảm tải xử lý.

## v3.9.1 — 14/10/2026 20:32

- **[8dd950f](https://github.com/huyvu2512/youtube-customizer/commit/8dd950fab88f3c64719bcc3e0906d0b566aa2f7b)** Tách độ trễ mạng và tốc độ tải, bỏ chỉ số DOM, thêm mức cảnh báo xanh-vàng-đỏ.

## v3.9.0 — 14/10/2026 20:24

- **[c6dcdd2](https://github.com/huyvu2512/youtube-customizer/commit/c6dcdd2e6618ebfeb6ecad51021f482337fcdf6f)** Bổ sung quy trình làm việc và danh sách kiểm tra phát hành trong `AGENTS.md`.
- **[fee1bba](https://github.com/huyvu2512/youtube-customizer/commit/fee1bbac26a5bc2c7efc51bda150688fe2af24e1)** Ưu tiên GitHub API để kiểm tra cập nhật không dùng bộ nhớ đệm và dọn các khóa ngôn ngữ không còn dùng.
- **[6f5d699](https://github.com/huyvu2512/youtube-customizer/commit/6f5d69908e292c1b89fe2aae7e883516c937acd1)** Cập nhật phiên bản.

## v3.8.9 — 14/10/2026 20:12

- **[602b228](https://github.com/huyvu2512/youtube-customizer/commit/602b228b1c4931a5f46589fb6bae95b33aa91f49)** Đo FPS video thực tế, độ trễ mạng khi phát trực tiếp và dung lượng bộ đệm video.
- **[fd53efb](https://github.com/huyvu2512/youtube-customizer/commit/fd53efb3bd9485cfc233793d5daf76e83330eebc)** Cập nhật phiên bản.

## v3.8.8 — 14/10/2026 17:44

- **[377d891](https://github.com/huyvu2512/youtube-customizer/commit/377d8917557b06a729d1be03cf59d73d152e309b)** Rút gọn bảng theo dõi hiệu năng còn bốn thông số, bỏ tiêu đề.
- **[17b3d7f](https://github.com/huyvu2512/youtube-customizer/commit/17b3d7fd09db3b21e637b536e8a8e66d5c77964a)** Cập nhật phiên bản.

## v3.8.7 — 14/10/2026 17:26

- **[23843d7](https://github.com/huyvu2512/youtube-customizer/commit/23843d7f42094b41c7a603b258e9da711113ee8b)** Bổ sung bảng theo dõi hiệu năng theo thời gian thực và sắp xếp lại bố cục thẻ Trình phát.
- **[06a0bc7](https://github.com/huyvu2512/youtube-customizer/commit/06a0bc7394404d99b5aa3d42ef9b24b51591f43a)** Bổ sung điều kiện thoát sớm và tối ưu bộ theo dõi thay đổi DOM.
- **[cdf031e](https://github.com/huyvu2512/youtube-customizer/commit/cdf031ee92ae787cb38201de27b0ed4529f0a26c)** Dùng GitHub Raw và GitHub API để kiểm tra cập nhật không bị trễ do bộ nhớ đệm.
- **[14076e5](https://github.com/huyvu2512/youtube-customizer/commit/14076e5cf562cbd52b5475d81abe3d97a6858135)** Cập nhật phiên bản.

## v3.8.6 — 14/10/2026 13:05

- **[29bdb85](https://github.com/huyvu2512/youtube-customizer/commit/29bdb8584aa8fc38da3879042096a09f36cb3f70)** Chặn thông báo gián đoạn của YouTube trong `snackbar-container`.
- **[b24f90b](https://github.com/huyvu2512/youtube-customizer/commit/b24f90b541ab0eb72fbcba54a106b143a84c9fde)** Cập nhật phiên bản và đẩy các bản sửa lỗi mới nhất.

## v3.8.5 — 14/10/2026 12:50

- **[993210b](https://github.com/huyvu2512/youtube-customizer/commit/993210b7844dbd7b600a537f4722878bd140be3c)** Tắt `autoDismissPromos` mặc định và chỉ áp dụng kiểu hiển thị khi có `ytc-auto-dismiss`.
- **[1cf211d](https://github.com/huyvu2512/youtube-customizer/commit/1cf211df8d6e4e648ae08700860d2af5f76c5e48)** Tăng khả năng đóng bong bóng thông báo gián đoạn và sửa lỗi kiểm tra CORS trước khi cập nhật.
- **[519a4a9](https://github.com/huyvu2512/youtube-customizer/commit/519a4a96f261b3594ce202a938383ca5a8b264bb)** Sửa thông báo gián đoạn, khóa bộ đệm khi toàn màn hình và làm mượt đồng bộ phát trực tiếp.

## v3.8.4 — 09/10/2026 12:11

- **[46c588a](https://github.com/huyvu2512/youtube-customizer/commit/46c588a5c0fbf43f52e4686621f7937a831bac6e)** Tạo hiệu ứng chiếu sáng biến dạng theo mép và chuyển màu liền mạch cho Ambilight.

## v3.8.3 — 09/10/2026 12:00

- **[07a0269](https://github.com/huyvu2512/youtube-customizer/commit/07a026912526b4327b820d44e8ea334737ba9c4d)** Khôi phục tỷ lệ khung hình gốc, sửa các bảng khi toàn màn hình và giảm độ trễ xem trước.

## v3.8.2 — 09/10/2026 02:51

- **[98c66e5](https://github.com/huyvu2512/youtube-customizer/commit/98c66e5e03127310944950eacf10adcdeafcb2ec)** Làm mới bộ nhớ đệm và đồng bộ phiên bản cùng nhật ký thay đổi.

## v3.8.1 — 09/10/2026 02:48

- **[6ca79ba](https://github.com/huyvu2512/youtube-customizer/commit/6ca79ba222c3aa9e59d76ccaabf2a87392e49cc0)** Sửa lỗi Ambilight tự bật khi tải lại hoặc mở video mới dù công tắc đang tắt.
- **[b43c2c7](https://github.com/huyvu2512/youtube-customizer/commit/b43c2c75d658adf4ca41979a070bfdc884b9cc4c)** Sửa lỗi đổi ngôn ngữ, tách menu khỏi bảng cài đặt và bỏ biểu tượng cùng ô tìm kiếm.
- **[4c55076](https://github.com/huyvu2512/youtube-customizer/commit/4c5507652cf3e39b48f923c1e55d651903514864)** Thêm lựa chọn ngôn ngữ giao diện với danh sách thả xuống và bổ sung README tiếng Anh.
- **[588be3c](https://github.com/huyvu2512/youtube-customizer/commit/588be3c97298e1dc72e6ed2bd8cef242777cd9a1)** Hoàn tác tính năng phụ đề tự động, giữ nguyên phần tinh chỉnh Ambilight.
- **[969bb6f](https://github.com/huyvu2512/youtube-customizer/commit/969bb6f9a1566f0b492abe04650548bd5c774bc0)** Tối ưu việc tải lại phụ đề và bổ sung API `translationLanguage`.
- **[b497b47](https://github.com/huyvu2512/youtube-customizer/commit/b497b476fc589ea7ca97df424c85171ec6ff9de4)** Sửa lỗi cú pháp chú thích trong `tampermonkey.user.js` và xử lý an toàn `document.body` trong phụ đề tự động.
- **[0b595d2](https://github.com/huyvu2512/youtube-customizer/commit/0b595d224a67b8f95c60716f9cb0465729857935)** Thêm phụ đề tự động cho video trực tiếp và video thường, ghim ngôn ngữ ưu tiên và chỉnh lại biểu tượng Ambilight.

## v3.8.0 — 09/10/2026 01:17

- **[8d59ae3](https://github.com/huyvu2512/youtube-customizer/commit/8d59ae3b18c09a41462cb67a5cb1775f66b7a6d4)** Phát hành Ambilight 2.0 Cinema với huy hiệu ngôi sao, phủ kín các góc và cập nhật tài liệu.

## v3.7.7 — 09/10/2026 01:06

- **[6a8327c](https://github.com/huyvu2512/youtube-customizer/commit/6a8327c8d3d931cfcdad20615379f83c463e0d21)** Mở rộng vùng sáng lên 2.200 px, phủ qua cả phần bình luận.

## v3.7.6 — 09/10/2026 00:57

- **[a9d2ae1](https://github.com/huyvu2512/youtube-customizer/commit/a9d2ae182d6bbc3931a2297d7118a11595c36c20)** Mở rộng vùng nền thêm 60 px ngoài khung nhìn để loại bỏ hoàn toàn các góc trắng.

## v3.7.5 — 09/10/2026 00:53

- **[85d050b](https://github.com/huyvu2512/youtube-customizer/commit/85d050b3481c457e466361d010bea179aa15b44d)** Làm ô tìm kiếm trong suốt hoàn toàn ở giao diện sáng và xử lý vùng viền đen để màu Ambilight rõ hơn.

## v3.7.4 — 09/10/2026 00:46

- **[09e655f](https://github.com/huyvu2512/youtube-customizer/commit/09e655f36e85c8576b81f4902519f6d84610a4f5)** Tách kiểu giao diện sáng và tối, sửa thanh đầu trang bị trắng khi cuộn và loại bỏ quầng trắng quanh video cùng trang web.

## v3.7.3 — 09/10/2026 00:17

- **[649c25a](https://github.com/huyvu2512/youtube-customizer/commit/649c25a1701ce1d8aaea287cd59898b4aea1c309)** Thêm công tắc tự động cập nhật, kiểm tra qua API và liên kết đến bản mới.

## v3.7.2 — 09/10/2026 00:11

- **[aa5c86d](https://github.com/huyvu2512/youtube-customizer/commit/aa5c86d02d9be57aaf44fd044a395594fe4367a2)** Thiết kế không viền; làm khung danh sách phát và mô tả trong suốt hoàn toàn.

## v3.7.1 — 08/10/2026 23:42

- **[f6b98ee](https://github.com/huyvu2512/youtube-customizer/commit/f6b98ee366945362e8a4f5416fb0cc11a86787cd)** Sửa độ trong suốt của ô tìm kiếm và bảng danh sách phát, loại bỏ các mảng nền xám đục.

## v3.7.0 — 08/10/2026 23:31

- **[f22fb1d](https://github.com/huyvu2512/youtube-customizer/commit/f22fb1dbb417be90e78b2686278281dc19d90cce)** Đồng bộ phiên bản 3.7.0 trong toàn bộ hệ thống và sửa bộ nhớ đệm Tampermonkey cùng `APP_VERSION`.

## v3.6.9 — 08/10/2026 23:24

- **[9d57050](https://github.com/huyvu2512/youtube-customizer/commit/9d570501e64cd4d1b23519ec1309ea6bbaa04f24)** Sửa lỗi giật video khi mở phát trực tiếp và chuyển video; tăng ngưỡng bắt kịp lên 30 giây; bỏ thao tác tua lặp trong `snapToLive`.
- **[0ed4dd8](https://github.com/huyvu2512/youtube-customizer/commit/0ed4dd86206c969b66a4911747702f36cea58b7d)** Làm trong suốt ô tìm kiếm, danh sách phát và thẻ bộ lọc; sửa thao tác nhấn huy hiệu phát trực tiếp.

## v3.6.8 — 08/10/2026 23:06

- **[b86115f](https://github.com/huyvu2512/youtube-customizer/commit/b86115f34454a632c10dd99cf12ee5ae0e592b3b)** Mở rộng Ambilight toàn chiều ngang kiểu rạp chiếu, làm trong suốt thanh đầu trang và giữ nguyên độ nét video.

## v3.6.7 — 08/10/2026 22:40

- **[1f53191](https://github.com/huyvu2512/youtube-customizer/commit/1f531912d0cb4773e1b731b3745da63211984c59)** Tạo tiện ích Ambilight độc lập để thử nghiệm cục bộ và loại bỏ các quy tắc giao diện sáng xung đột.
- **[769e496](https://github.com/huyvu2512/youtube-customizer/commit/769e496bf7593b26bcbc5b8891b97182335e7bf8)** Sửa lỗi nền trắng bằng cách giữ nền gốc ở tông tối.

## v3.6.6 — 08/10/2026 19:26

- **[0a4576b](https://github.com/huyvu2512/youtube-customizer/commit/0a4576bdd13f88ef0258a99b9310824b60627f0a)** Tạo dải sáng ở bốn cạnh, làm trong suốt thanh đầu trang và loại bỏ thanh cuộn ngang.

## v3.6.5 — 08/10/2026 19:05

- **[26f64e7](https://github.com/huyvu2512/youtube-customizer/commit/26f64e78cad93cca300c51058bc392f3f3373f7e)** Cập nhật phiên bản.

## v3.6.2 — 08/10/2026 19:01

- **[d89518c](https://github.com/huyvu2512/youtube-customizer/commit/d89518c2f2a7278c83a7e0139d9009c2e88ed0d3)** Căn trang xem video toàn chiều ngang, không để lại khoảng đen.

## v3.6.1 — 08/10/2026 16:07

- **[2059f2d](https://github.com/huyvu2512/youtube-customizer/commit/2059f2d3c3cee34d7eeeadb901cd6f9874d2258e)** Căn chính xác vùng sáng ở mép, làm trong suốt thanh đầu trang và bảng danh sách phát.
- **[b5f331c](https://github.com/huyvu2512/youtube-customizer/commit/b5f331ce6dc21f91696cfd71010555d711c8440b)** Sắp xếp `hideMixes` dưới `hideShopping` và `blockAv1` dưới `audioOnlyMode`.
- **[0273e0c](https://github.com/huyvu2512/youtube-customizer/commit/0273e0c4e46407f8926fd09941173fab20bc57e0)** Tạo Ambilight toàn màn hình với vùng sáng rộng, hai lớp phát sáng và chiều sâu ở cạnh kiểu OLED.

## v3.6.0 — 08/10/2026 15:27

- **[8f57749](https://github.com/huyvu2512/youtube-customizer/commit/8f57749829bd04bcb59ac93ceb55db65a4aeb1aa)** Chuyển `hideShopping` sang thẻ Bộ lọc và bổ sung giải mã Base64 dự phòng cho trình kiểm tra cập nhật.

## v3.5.9 — 08/10/2026 15:19

- **[e109f8a](https://github.com/huyvu2512/youtube-customizer/commit/e109f8a5b67f85fb0bcb22a0aafdf383e0e1ef5f)** Nâng cấp Ambilight toàn màn hình, sửa lỗi tràn sáng ở mép, tự tắt hiệu ứng điện ảnh gốc và kiểm tra cập nhật theo thời gian thực.

## v3.5.8 — 08/10/2026 15:10

- **[6ae65ec](https://github.com/huyvu2512/youtube-customizer/commit/6ae65ecdb8aeac654d189bbd262ddc1c915e8697)** Mặc định khóa thời gian đã phát để sửa lỗi nền và bỏ công tắc tương ứng.

## v3.5.7 — 08/10/2026 15:00

- **[9e073ad](https://github.com/huyvu2512/youtube-customizer/commit/9e073ad355d7596adde7cc4ce22976f940406bef)** Bổ sung tính năng Ánh sáng phòng (Ambilight) được tối ưu hiệu năng.

## v3.5.6 — 08/10/2026 14:42

- **[43ca839](https://github.com/huyvu2512/youtube-customizer/commit/43ca83916796cbb00abfb05521393361455ce3b2)** Tự mở thẻ cập nhật, đếm ngược trước khi tải lại và tự quay về trang sau khi tải.

## v3.5.5 — 08/10/2026 14:32

- **[54635d0](https://github.com/huyvu2512/youtube-customizer/commit/54635d0111bc9f1ae23843bbc45c3589c1f335f1)** Khóa cố định thời gian đã phát, tự động F5 khi bật Live DVR.

## v3.5.4 — 08/10/2026 14:14

- **[971b14f](https://github.com/huyvu2512/youtube-customizer/commit/971b14f5f1b2a5f8a9a7832fbac7189a08f5aa32)** Hoàn thiện mở khóa Live DVR v3.5.4, gỡ bỏ Server ABR, bảo đảm Zero-Lag.

## v3.5.3 — 08/10/2026 13:19

- **[d717ad8](https://github.com/huyvu2512/youtube-customizer/commit/d717ad8ac45eb517ae1421a458a90d69a7abdf7d)** Tối ưu khi không hoạt động, chỉ chạy bộ lập lịch bình luận chạy ngang khi cần và cô lập bộ theo dõi thay đổi.

## v3.5.2 — 08/10/2026 13:04

- **[fcb69d7](https://github.com/huyvu2512/youtube-customizer/commit/fcb69d71d95e0aa4cc5b033d113af90454a801b0)** Sửa lỗi mất hình (màn hình đen nhưng vẫn có tiếng) khi thoát chế độ toàn màn hình.

## v3.5.1 — 08/10/2026 12:49

- **[d46c8e9](https://github.com/huyvu2512/youtube-customizer/commit/d46c8e9ba4a6ef384b5ef4b6339ea5e817395858)** Đại tu hiệu năng trang xem video, giảm độ trễ khi tua, dùng trò chuyện trực tiếp và thao tác trình phát.

## v3.5.0 — 07/10/2026 22:05

- **[24db3d6](https://github.com/huyvu2512/youtube-customizer/commit/24db3d68f419936cf2e739ce43e96591197c0f4c)** Cập nhật phiên bản lên v3.5.0 và đại tu hiệu năng.

## v3.4.0 — 05/10/2026 14:49

- **[215266e](https://github.com/huyvu2512/youtube-customizer/commit/215266eedccd3b466c6036731192ceb4931d6cb7)** Thêm nút cài đặt Tampermonkey và hướng dẫn bật quyền cho tập lệnh người dùng.
- **[32b0f9a](https://github.com/huyvu2512/youtube-customizer/commit/32b0f9aef32c510d6109ceef869254c46f299c50)** Cập nhật phiên bản lên v3.4.0, sửa lỗi tua video nhảy 20 giây và chuẩn hóa tài liệu dự án.

## v3.3.8 — 23/09/2026 21:46

- **[2016fcf](https://github.com/huyvu2512/youtube-customizer/commit/2016fcfca78ca853294fa994ac56c383c0905a1e)** Cập nhật phiên bản lên v3.3.8 và chuyển mục kiểm tra cập nhật xuống cuối thẻ Thông tin.

## v3.3.7 — 23/09/2026 21:41

- **[741bd14](https://github.com/huyvu2512/youtube-customizer/commit/741bd142ca4f784cab3ea48df7bce547f266b51e)** Tinh chỉnh nút kiểm tra cập nhật và trạng thái phiên bản mới nhất.
- **[af0fd54](https://github.com/huyvu2512/youtube-customizer/commit/af0fd54c8f5905258352fe93bd8ec966b32c977f)** Đơn giản hóa mục ủng hộ thành huy hiệu liên kết mở trực tiếp.
- **[7fd2f97](https://github.com/huyvu2512/youtube-customizer/commit/7fd2f9722f03067cf262660dcd792acc06b5231e)** Gỡ walkthrough.md.
- **[8889f6c](https://github.com/huyvu2512/youtube-customizer/commit/8889f6cba75b8bbf33f762ffdb0f2c95f7fe6e86)** Thêm tính năng ẩn sản phẩm gắn thẻ mua sắm và chỉnh huy hiệu phiên bản màu đỏ trong suốt.
- **[61c59be](https://github.com/huyvu2512/youtube-customizer/commit/61c59be4a55b41c4c2acac4557e05fa626603534)** Sửa lỗi xô lệch thẻ menu, thu gọn khung cập nhật và cập nhật thông tin nhà phát triển cùng mục ủng hộ.
- **[afa3c60](https://github.com/huyvu2512/youtube-customizer/commit/afa3c60c1379c65a658b52ca7a764b30484515ef)** Đồng bộ màu huy hiệu độ phân giải với huy hiệu liên kết màu xanh.
- **[b3967b3](https://github.com/huyvu2512/youtube-customizer/commit/b3967b30eeb9bebafda86f2ab1a1eea2bb5e57a9)** Thêm thẻ Thông tin và đưa tùy chọn độ phân giải video lên đầu mục Tối ưu.

## v3.3.6 — 23/09/2026 20:47

- **[a16c398](https://github.com/huyvu2512/youtube-customizer/commit/a16c398cdb94e0d80f4a6fd1c11bbec10d180b72)** Sắp xếp lại menu cài đặt và hoàn thiện tính năng ưu tiên độ phân giải video.

## v3.3.5 — 23/09/2026 20:40

- **[1210784](https://github.com/huyvu2512/youtube-customizer/commit/1210784c4a055fa79b3faa8e7a4f2b955c4e8079)** Thêm tính năng ưu tiên độ phân giải video.

## v3.3.4 — 23/09/2026 20:27

- **[2144161](https://github.com/huyvu2512/youtube-customizer/commit/2144161ca0494a929705592b8593ee710ebbdef7)** Chuyển tùy chọn ẩn danh sách phát và Mix xuống cuối thẻ Bộ lọc.
- **[94fbfda](https://github.com/huyvu2512/youtube-customizer/commit/94fbfda746205b52556bfd9e9b807f0f0a756e3b)** Sửa triệt để lỗi video trong thẻ Âm nhạc và ẩn danh sách phát khóa học.

## v3.3.3 — 23/09/2026 20:08

- **[1d1c7ab](https://github.com/huyvu2512/youtube-customizer/commit/1d1c7ab490d1fb914031ba3bb34fcbf01aafb509)** Cập nhật `APP_VERSION` lên 3.3.3 và đồng bộ phiên bản trên toàn hệ thống.
- **[35fcf4a](https://github.com/huyvu2512/youtube-customizer/commit/35fcf4afd3e75ed93273ef830086c2778347f292)** Sửa lỗi thẻ Âm nhạc và tính năng ẩn danh sách phát trong kết quả tìm kiếm.

## v3.3.2 — 23/09/2026 19:49

- **[99cf6b2](https://github.com/huyvu2512/youtube-customizer/commit/99cf6b21bbad952047c926406bc5a8a308280579)** Xử lý triệt để tính năng tự động tắt trò chuyện trực tiếp.

## v3.3.1 — 23/09/2026 15:21

- **[3edf696](https://github.com/huyvu2512/youtube-customizer/commit/3edf69637179c425b07792c2029ce5dc767da6f6)** Đổi biểu tượng `hideMixes` thành biểu tượng danh sách phát và tăng cỡ chữ huy hiệu chỉ phát âm thanh.
- **[bc78895](https://github.com/huyvu2512/youtube-customizer/commit/bc788951a28ca917f367acdb6e53b9d2b34c6ab5)** Gỡ tính năng tua quảng cáo tự động 16 lần của `adShield` và thêm liên kết uBlock Origin trong thẻ Trình phát.
- **[cb80420](https://github.com/huyvu2512/youtube-customizer/commit/cb80420ff1d33b57ce13096177be0488cccf9ad1)** Phát hành v3.3.1, thêm tính năng ẩn Mix vào thẻ Bộ lọc và áp dụng mẫu 1 cho huy hiệu chỉ phát âm thanh.

## v3.3.0 — 23/09/2026 14:45

- **[0d65cc4](https://github.com/huyvu2512/youtube-customizer/commit/0d65cc45d65f784d468ddada2f344aa2150cdd78)** Gỡ `bgTabSaver` do gây khựng và rút gọn huy hiệu chỉ phát âm thanh thành dòng chữ đơn giản.
- **[60c5a21](https://github.com/huyvu2512/youtube-customizer/commit/60c5a216c87f4afbcd9b1de84abd2b25646beedc)** Gỡ thông báo nổi và sắp xếp lại các tính năng tối ưu theo mức đề xuất.
- **[126928b](https://github.com/huyvu2512/youtube-customizer/commit/126928b88beb7256cc4024ab4d72d3cbe3495ab0)** Thêm thẻ Tối ưu với năm tính năng tiết kiệm tài nguyên.

## v3.2.31 — 23/09/2026 13:55

- **[6cdbdea](https://github.com/huyvu2512/youtube-customizer/commit/6cdbdea8c8a53333023ac610666f540632101e68)** Bổ sung nhật ký thay đổi vào phần đầu tệp `tampermonkey.user.js`.
- **[59c0f9c](https://github.com/huyvu2512/youtube-customizer/commit/59c0f9c2cd906dbb476d8cf643a959a27e4e03fb)** Bỏ tự động cuộn bắt buộc trong khung trò chuyện gốc để có thể cuộn lên.
- **[ce483ab](https://github.com/huyvu2512/youtube-customizer/commit/ce483abce300abac681ea076058c7ed8737f3a67)** Bỏ kiểm tra đóng quá sớm và thêm bộ theo dõi tự đóng khi tải trang lần đầu.

## v3.2.30 — 23/09/2026 13:36

- **[6f179c9](https://github.com/huyvu2512/youtube-customizer/commit/6f179c9a8b344920d975a8b2dbf20976dfbceef2)** Nhấn nút đóng X gốc thay vì ẩn khung trò chuyện.

## v3.2.29 — 23/09/2026 13:15

- **[d6baed5](https://github.com/huyvu2512/youtube-customizer/commit/d6baed54a4220d22fdcf894960cb9b4afbc254a2)** Đổi tên thành “Tắt trò chuyện trực tiếp” và chỉ tự thu gọn lúc đầu.

## v3.2.28 — 23/09/2026 12:57

- **[ee6bc96](https://github.com/huyvu2512/youtube-customizer/commit/ee6bc964f260fa1cbd683f455c6377a8a5ebaf59)** Bỏ các thao tác nhấn giả gây bật tắt trò chuyện gốc liên tục.

## v3.2.27 — 23/09/2026 12:40

- **[90eec46](https://github.com/huyvu2512/youtube-customizer/commit/90eec466d89cec8b4ed67924408d1cc95cb7cf4c)** Tối ưu tùy chọn trò chuyện trực tiếp và duy trì kết nối khi chuyển sang chế độ rạp.

## v3.2.25 — 23/09/2026 10:45

- **[2fbe545](https://github.com/huyvu2512/youtube-customizer/commit/2fbe545d16ed7390827df8c9fe4030c73aa3db26)** Khắc phục lỗi đơ khi vào phát trực tiếp và tối ưu tốc độ trang chủ.

## v3.2.24 — 23/09/2026 10:04

- **[16310a6](https://github.com/huyvu2512/youtube-customizer/commit/16310a6b64b0143bec047d467c3df145e55714ef)** Chuyển các tùy chọn ẩn trò chuyện trực tiếp sang thẻ Trình phát trong bảng cài đặt.

## v3.2.23 — 23/09/2026 10:01

- **[bf51479](https://github.com/huyvu2512/youtube-customizer/commit/bf51479732049bc23d3b9080b2999c3e179dba8a)** Đổi biểu tượng quản trị thành khiên và dừng hoàn toàn trò chuyện nền khi lớp phủ tắt.

## v3.2.22 — 23/09/2026 09:48

- **[ff29ff7](https://github.com/huyvu2512/youtube-customizer/commit/ff29ff7b262c3e7ec74a1e3172e39053c49c8994)** Tự mở rộng mô tả video khi ẩn trò chuyện trực tiếp, sửa ảnh đại diện quản trị và huy hiệu trong khung phát trực tiếp.

## v3.2.21 — 23/09/2026 09:38

- **[9ad1116](https://github.com/huyvu2512/youtube-customizer/commit/9ad1116c2aaeb926418331de4d3362dbd51d9c22)** Sửa lỗi menu tự động, tối ưu RAM khi phát trực tiếp và ẩn biểu tượng xem trước trò chuyện.

## v3.2.20 — 23/09/2026 09:12

- **[8b31cfc](https://github.com/huyvu2512/youtube-customizer/commit/8b31cfc72b0d8cd5b30ccaabf6aaca6b46db0296)** Ngăn bật trò chuyện trực tiếp ngoài luồng phát trực tiếp, ẩn hoàn toàn trò chuyện gốc và sửa bộ lọc biểu tượng cảm xúc.

## v3.2.19 — 23/09/2026 08:30

- **[692be48](https://github.com/huyvu2512/youtube-customizer/commit/692be48a097161763dbfd3277d71315dbd3f090a)** Vẽ lại biểu tượng menu sắc nét theo phong cách YouTube và cập nhật phiên bản.

## v3.2.18 — 23/09/2026 08:25

- **[7b55c6e](https://github.com/huyvu2512/youtube-customizer/commit/7b55c6ec2eff54fb471f79009e05d65d27a347af)** Đồng bộ kiểu hiển thị bộ chọn số cột và trò chuyện trực tiếp theo thanh thẻ ở cả giao diện sáng lẫn tối.
- **[0a6a77a](https://github.com/huyvu2512/youtube-customizer/commit/0a6a77acdb0a74bb7feaa9ec25916b5238ca907d)** Tối ưu giao diện sáng với nút cài đặt màu đen và bộ chọn số cột, đồng thời cập nhật phiên bản.

## v3.2.17 — 23/09/2026 08:02

- **[293520b](https://github.com/huyvu2512/youtube-customizer/commit/293520b9e2bfcfbff448e50fde806085f9cd093d)** Sửa lỗi xem trước video khi rê chuột trên trang chủ ở chế độ chia cột.
- **[3e5bcde](https://github.com/huyvu2512/youtube-customizer/commit/3e5bcde3fcbb1a5bd007c1648fff8cff7dd9bf64)** Sửa lỗi xem trước video ngay trong ô khi rê chuột trên lưới trang chủ.
- **[145d18a](https://github.com/huyvu2512/youtube-customizer/commit/145d18ae4dcc654f9a5b86be82456e647d4d36e0)** Ngăn đồng bộ phát trực tiếp kích hoạt trên video phát lại đã kết thúc.

## v3.2.16 — 22/09/2026 23:46

- **[06672b4](https://github.com/huyvu2512/youtube-customizer/commit/06672b44f49842036ee15c547172310b222fa9fb)** Giới hạn tin nhắn tồn đọng ban đầu và chỉ xử lý theo nhóm bốn tin mới nhất để tránh bình luận chạy ngang quá dày.

## v3.2.15 — 22/09/2026 23:42

- **[dcc692b](https://github.com/huyvu2512/youtube-customizer/commit/dcc692b8c99b8e480a5b512e458e26ada0a3c137)** Bổ sung tự ẩn trò chuyện trực tiếp gốc và bộ lọc biểu tượng cảm xúc cho trò chuyện.

## v3.2.14 — 22/09/2026 23:28

- **[496a6c4](https://github.com/huyvu2512/youtube-customizer/commit/496a6c495b848c30aa917e4edbd5dccfecc8d942)** Nhận diện chính xác Live DVR, ngăn `adShield` sửa `currentTime` và tự bắt kịp thời điểm trực tiếp khi tải.

## v3.2.13 — 22/09/2026 23:24

- **[fa5dbaa](https://github.com/huyvu2512/youtube-customizer/commit/fa5dbaaa1b0d1ffe6a1af14bfc9640f1b2c8d489)** Sửa lỗi âm thanh chồng lặp và loại bỏ vòng lặp tải lại trong tính năng đồng bộ phát trực tiếp.

## v3.2.12 — 22/09/2026 23:15

- **[22dc35e](https://github.com/huyvu2512/youtube-customizer/commit/22dc35e53c5d7cf06619ec2858be11d9e9e9a085)** Sửa lỗi luồng trực tiếp nhảy về 0:00 và tình trạng tab chiếm 100% CPU khi bật tắt trò chuyện.

## v3.2.11 — 22/09/2026 23:06

- **[e6432bd](https://github.com/huyvu2512/youtube-customizer/commit/e6432bd577e92b54eee9c5612af479c5172a11e2)** Hỗ trợ mở trò chuyện trực tiếp ở chế độ toàn màn hình qua thanh thao tác hoặc bảng tương tác.

## v3.2.10 — 22/09/2026 22:52

- **[133d02a](https://github.com/huyvu2512/youtube-customizer/commit/133d02aa39ab86818a8625a37b08a7ec11beab70)** Gỡ huy hiệu quản trị khỏi khung phát trực tiếp và sửa nút bật tắt trò chuyện khi toàn màn hình.

## v3.2.9 — 22/09/2026 22:40

- **[cf90641](https://github.com/huyvu2512/youtube-customizer/commit/cf90641b61d592870813b529031db1564d30d7c7)** Tính đúng kích thước video khi thoát toàn màn hình để loại bỏ màn hình đen.
- **[ea11fa7](https://github.com/huyvu2512/youtube-customizer/commit/ea11fa74e084e6ff23b2daf1d5889fe0fe92ac96)** Cải thiện thao tác bật tắt trò chuyện gốc, sửa màn hình đen khi thoát toàn màn hình, làm mới khung phát trực tiếp và kéo thả ở 60 FPS.

## v3.2.8 — 22/09/2026 21:55

- **[8bf6df8](https://github.com/huyvu2512/youtube-customizer/commit/8bf6df8e0b0ee75c769636e7ad064e2661766f32)** Sửa lỗi vi phạm CSP của Trusted Types, hỗ trợ video phát lại và chỉnh nhãn trợ năng.

## v3.2.7 — 22/09/2026 21:41

- **[90af7d3](https://github.com/huyvu2512/youtube-customizer/commit/90af7d3babd6850350003f5fcea7c537364b0571)** Khôi phục quy trình trò chuyện trực tiếp ổn định từ commit `a65e44a`.

## v3.2.6 — 22/09/2026 21:26

- **[346f3c8](https://github.com/huyvu2512/youtube-customizer/commit/346f3c8be3c966c341ecc153d8aba325f5e49f60)** Hoàn tất sửa bình luận chạy ngang và lớp phủ phát trực tiếp, đồng thời tải trước tức thì.

## v3.2.5 — 22/09/2026 21:16

- **[e98319b](https://github.com/huyvu2512/youtube-customizer/commit/e98319b0cd576327ff20fc324594188775da5fd1)** Sửa lỗi ẩn trò chuyện trong luồng đang phát và tải trước các tin nhắn gần đây.

## v3.2.4 — 22/09/2026 20:03

- **[efaeb38](https://github.com/huyvu2512/youtube-customizer/commit/efaeb38ea8a0d006b7242c1d7ee5bf8631e4368b)** Sửa xung đột với uBlock, thêm lá chắn quảng cáo và chia mã nguồn thành các mô-đun.

## v3.2.3 — 22/09/2026 19:33

- **[6d73d04](https://github.com/huyvu2512/youtube-customizer/commit/6d73d044621fedd440f1cc5a5380e566e3a775ae)** Quay lại dùng `localStorage` trực tiếp, không ghi đè bộ nhớ đệm.
- **[1dee761](https://github.com/huyvu2512/youtube-customizer/commit/1dee761da091378e8cfd1a177bef1cdf65740b3e)** Khôi phục luồng trò chuyện trực tiếp, sửa nhận diện thời điểm trực tiếp và kích thước vùng cuộn.
- **[8a7b003](https://github.com/huyvu2512/youtube-customizer/commit/8a7b003dfda8b4113e658dd12198b643d906f15f)** Cải thiện kiểm tra cập nhật bằng cách bỏ dùng bộ nhớ đệm và tìm nút động.
- **[d4def0f](https://github.com/huyvu2512/youtube-customizer/commit/d4def0f4d85d56c9cee386a460cda152fedfb69b)** Giữ trò chuyện gốc hiển thị khi mở và mở rộng video toàn màn hình khi trò chuyện bị ẩn.

## v3.2.2 — 22/09/2026 18:11

- **[6255737](https://github.com/huyvu2512/youtube-customizer/commit/6255737725c964a068de6d7e8e91a6f152150087)** Ẩn lớp phủ trò chuyện khi video đang tạm dừng hoặc chưa phát đến thời điểm trực tiếp.
- **[05b117d](https://github.com/huyvu2512/youtube-customizer/commit/05b117dd9ce08c59a2aa43277ad4173614c3e1f6)** Viết lại `loadConfig` và `saveConfig` theo cách đơn giản, ổn định; sửa lỗi đặt lại cấu hình khi nhấn F5.
- **[3794689](https://github.com/huyvu2512/youtube-customizer/commit/37946894a686703a22f20e34c26bc1983d50c15d)** In đậm tên tác giả để đồng bộ với nội dung tin nhắn.
- **[e4fb5c0](https://github.com/huyvu2512/youtube-customizer/commit/e4fb5c095954179143cc5b6633bab5def1787d9d)** Chuyển đồng bộ phát trực tiếp sang thẻ Bố cục, thêm thông báo cập nhật từ xa và bảo vệ bộ nhớ đệm cài đặt.

## v3.2.1 — 22/09/2026 12:42

- **[bc89445](https://github.com/huyvu2512/youtube-customizer/commit/bc89445c88c2df4615e022d0eae233475f12ab15)** Mặc định ba cột, chuyển đổi cấu hình cũ, sửa tin nhắn nhiều dòng bị chồng lấp, giữ lề 10 px khi phóng to và in đậm chữ trò chuyện.

## v3.2.0 — 22/09/2026 12:24

- **[a65e44a](https://github.com/huyvu2512/youtube-customizer/commit/a65e44ad37f5799837ad0fb43002e9d64cfb06a1)** Sửa bố cục huy hiệu quản trị, khôi phục cỡ biểu tượng cảm xúc trong bình luận chạy ngang và hiển thị hướng dẫn sau cập nhật.

## v3.1.9 — 22/09/2026 11:42

- **[3bce3dc](https://github.com/huyvu2512/youtube-customizer/commit/3bce3dcc961290bc68da3b1fee940e1f5397c7d1)** Bỏ biểu tượng cảm xúc và tắt hoạt ảnh nổi gây giật trong chú giải hướng dẫn.

## v3.1.8 — 22/09/2026 11:33

- **[2764e0b](https://github.com/huyvu2512/youtube-customizer/commit/2764e0ba4a3e1853ec41176ec8473c3d73638295)** Thêm chú giải hướng dẫn lần đầu và mặc định tắt mọi tính năng, đồng thời lưu cài đặt lâu dài.

## v3.1.7 — 22/09/2026 11:24

- **[ba26da7](https://github.com/huyvu2512/youtube-customizer/commit/ba26da79241c54f9a3e2126bdd3385f3b284a328)** Sửa lỗi đặt lại trò chuyện khi về trang chủ và ngăn tự đóng các menu trò chuyện.

## v3.1.6 — 22/09/2026 11:14

- **[dd1bac9](https://github.com/huyvu2512/youtube-customizer/commit/dd1bac91f1c4c39be36c6feed04509dbbcf7376a)** Thu gọn chữ khung phát trực tiếp còn 10 px, co giãn khi toàn màn hình, chạy trò chuyện nền và sửa đồng bộ trực tiếp.

## v3.1.5 — 21/09/2026 23:38

- **[f22a4a2](https://github.com/huyvu2512/youtube-customizer/commit/f22a4a2cf0e2788df55f1c780e20c44ce2d1d959)** Thu gọn chữ khung phát trực tiếp còn 11 px, chống treo khi tự cuộn và chỉ duy trì trò chuyện trong phiên hiện tại.

## v3.1.4 — 21/09/2026 23:35

- **[1eb332b](https://github.com/huyvu2512/youtube-customizer/commit/1eb332b63839e7371128e38253dc2d4ca5caf54e)** Cố định vị trí góc bằng CSS, loại bỏ hiện tượng nhảy giữa màn hình khi phóng to và tự thu gọn trò chuyện gốc.

## v3.1.3 — 21/09/2026 23:23

- **[ee28952](https://github.com/huyvu2512/youtube-customizer/commit/ee289528994b50cb4dcad0d5b140b65c3ae41b9a)** Làm trong suốt khung phát trực tiếp, định vị theo tỷ lệ góc, thu gọn chữ và bỏ chế độ hiển thị cả hai.

## v3.1.2 — 21/09/2026 23:07

- **[42e396a](https://github.com/huyvu2512/youtube-customizer/commit/42e396af41c700d87587be616ac84d405daf0c07)** Giãn mật độ bình luận chạy ngang, tránh dồn tin nhắn lúc đầu và tối ưu khoảng cách giữa các làn.

## v3.1.1 — 21/09/2026 23:01

- **[bbc34fc](https://github.com/huyvu2512/youtube-customizer/commit/bbc34fcd91d373ffd76b07df1fcca2efb490592c)** Chạy trò chuyện nền độc lập theo mã video, sửa khả năng hiển thị khung phát trực tiếp và thêm chế độ hiển thị cả hai.

## v3.1.0 — 21/09/2026 22:53

- **[2117068](https://github.com/huyvu2512/youtube-customizer/commit/2117068bc8588414d1a5f9db2b486a4d62d824cf)** Bổ sung tính năng tự đồng bộ luồng trực tiếp để luôn theo kịp thời gian thực.

## v3.0.3 — 21/09/2026 22:50

- **[b66bb3b](https://github.com/huyvu2512/youtube-customizer/commit/b66bb3b44b2dc907109464d2bd38e34c8d5230cd)** Tối ưu bộ nhớ và CPU, bỏ bộ theo dõi gốc cùng bộ chọn `:has`, sửa khả năng hiển thị lớp phủ trò chuyện.

## v3.0.2 — 21/09/2026 22:41

- **[e5e46b8](https://github.com/huyvu2512/youtube-customizer/commit/e5e46b8d84bae447198b6aa2c93cf4f3eebf7d56)** Sửa lỗi trò chuyện dừng khi chuyển thẻ và bật chế độ phát nền im lặng gốc.

## v3.0.1 — 21/09/2026 22:33

- **[cbaae6c](https://github.com/huyvu2512/youtube-customizer/commit/cbaae6c710e654d0892f0b5d2771eb866efc0848)** Hiển thị bình luận chạy ngang ngẫu nhiên toàn màn hình và phát trò chuyện nền mà không cần mở thanh bên.

## v3.0.0 — 21/09/2026 22:30

- **[b77a23c](https://github.com/huyvu2512/youtube-customizer/commit/b77a23cfa0b59af6f8394c492076970b176584f2)** Bổ sung tránh va chạm giữa các làn, xếp hàng hiển thị mượt, bỏ tên tác giả và hạn chế khoảng trống.
- **[38d74cd](https://github.com/huyvu2512/youtube-customizer/commit/38d74cd0805399dc214bc195b98bc0882597b161)** Cập nhật phiên bản.

## v2.9.9.2 — 21/09/2026 22:21

- **[fbf3246](https://github.com/huyvu2512/youtube-customizer/commit/fbf32464b7a93e5a2884a0186cd7db513794908d)** Căn giữa khung ban đầu, giữ hiển thị đến khi rê chuột ra ngoài, tự làm mới khi kích hoạt và tăng độ ổn định khi nhận tin nhắn.

## v2.9.9.1 — 21/09/2026 21:54

- **[fc917c7](https://github.com/huyvu2512/youtube-customizer/commit/fc917c78271d0628c2e1eb8736d182b8bd8b3ddd)** Cập nhật phiên bản lên 2.9.9.1 để làm mới bộ nhớ đệm.

## v2.9.9 — 21/09/2026 21:49

- **[4fb6001](https://github.com/huyvu2512/youtube-customizer/commit/4fb60016d46d8c571cebbebe05b3fc600bb3e115)** Tách mô-đun `src/chat.js` và sửa lỗi nhận tin nhắn ở cả DOM chính lẫn iframe.
- **[4cce469](https://github.com/huyvu2512/youtube-customizer/commit/4cce4693dbb9a91fdd87ce8337c40e87efecf7a4)** Sửa lỗi trò chuyện trực tiếp không hiển thị trên video.

## v2.9.8 — 21/09/2026 21:26

- **[8252b38](https://github.com/huyvu2512/youtube-customizer/commit/8252b381b8ce94f386588b84bb5ed653c4d9b4ec)** Dùng hiệu ứng tua mặc định của YouTube cho phím Numpad 4/6 và A/D.

## v2.9.7 — 21/09/2026 21:21

- **[9842062](https://github.com/huyvu2512/youtube-customizer/commit/9842062047d538bc44dfe5f36c1fa38b6fe53430)** Mở rộng khung thẻ, thêm hiển thị thời gian tua trên màn hình và sửa lỗi trò chuyện trực tiếp.

## v2.9.6 — 21/09/2026 21:04

- **[907e62a](https://github.com/huyvu2512/youtube-customizer/commit/907e62aa53e22ccc85864c72d9294f3e3c78f8b6)** Vẽ lại toàn bộ biểu tượng SVG sắc nét theo chuẩn Material Design.

## v2.9.5 — 21/09/2026 20:53

- **[d0fc8d9](https://github.com/huyvu2512/youtube-customizer/commit/d0fc8d97e77d533b8ae1a0cea43f2a6ede86fcfe)** Chuyển Khám phá chủ đề sang Bộ lọc, đưa Mở khóa tua trực tiếp và Trò chuyện trực tiếp sang Giao diện.

## v2.9.4 — 21/09/2026 20:50

- **[4d22007](https://github.com/huyvu2512/youtube-customizer/commit/4d22007c6fb63ef81ef5366c49bc898c180a79cc)** Sửa lỗi phím Numpad, ngăn nhảy phần trăm và các phím Home/End/PageUp/PageDown.

## v2.9.3 — 21/09/2026 20:46

- **[90838ce](https://github.com/huyvu2512/youtube-customizer/commit/90838ce20062da139d9d166a2008d285ace4ae3f)** Tự động đóng thông báo gián đoạn và cửa sổ phiền nhiễu trên video.

## v2.9.2 — 21/09/2026 20:42

- **[3e5d1d9](https://github.com/huyvu2512/youtube-customizer/commit/3e5d1d9afbeb3be291ec551bcf915afbbec8394e)** Chuẩn hóa phím tắt: Numpad 4/6 tua 10 giây, 8/2 chỉnh âm lượng, 5 phát/dừng; ngăn nhảy phần trăm khi bật NumLock.

## v2.9.1 — 21/09/2026 17:14

- **[6604ebc](https://github.com/huyvu2512/youtube-customizer/commit/6604ebc24e8e4bd02a34dfd50b80a673c994b25e)** Thêm chú giải tính năng, chuẩn hóa trò chuyện trực tiếp và bỏ công tắc tua lùi.

## v2.9.0 — 21/09/2026 17:06

- **[1e00e99](https://github.com/huyvu2512/youtube-customizer/commit/1e00e996b67bbb53a488f8b08a4c15b2790051af)** Sửa triệt để lỗi liệt nút cài đặt hình bánh răng và rút gọn sơ đồ ASCII trong README.
- **[957f26a](https://github.com/huyvu2512/youtube-customizer/commit/957f26aa185710a023fdd32d7406689d1b6461a7)** Thêm lớp phủ trò chuyện trực tiếp trên video, gồm bình luận chạy ngang và khung phát trực tiếp.

## v2.8.0 — 21/09/2026 16:21

- **[c47fe5c](https://github.com/huyvu2512/youtube-customizer/commit/c47fe5cf722dad2ca641b5c78deb7ce4ebb35826)** Thêm tính năng mở khóa tua luồng trực tiếp (Live DVR).

## v2.7.0 — 21/09/2026 16:10

- **[491d565](https://github.com/huyvu2512/youtube-customizer/commit/491d565fac64f28eeb2cfd3017ad11553731556c)** Thêm tính năng ẩn hình mờ ở góc video.

## v2.6.0 — 21/09/2026 16:07

- **[3cf6525](https://github.com/huyvu2512/youtube-customizer/commit/3cf6525385bc2cc39bb049d9148105bf30ad06d5)** Thu gọn mã nguồn còn bốn tệp trong `src` và loại bỏ thư mục lồng nhau.
- **[2669bd7](https://github.com/huyvu2512/youtube-customizer/commit/2669bd70ed2486fe02287ec49e2c1e977717b9bd)** Tái cấu trúc mã nguồn thành các mô-đun trong `src` và thêm quy trình đóng gói.

## v2.6 — 21/09/2026 15:56

- **[0adfab2](https://github.com/huyvu2512/youtube-customizer/commit/0adfab2bbba0f8a5d1f1bba061eb104934b55a41)** Loại bỏ toàn bộ biểu tượng cảm xúc và biểu tượng trang trí trong README.
- **[79bf007](https://github.com/huyvu2512/youtube-customizer/commit/79bf0070aa8bd7f1e6c643fe3f7d04f2fc28a8be)** Thêm bốn tính năng và chia menu cài đặt thành bốn thẻ.

## v2.5.3 — 21/09/2026 15:40

- **[be32d44](https://github.com/huyvu2512/youtube-customizer/commit/be32d44a3c34616a47f12648a3dc8dabc0bd18ff)** Sửa lỗi số cột bị đặt lại thành 4 sau khi tải lại trang.

## v2.5.2 — 21/09/2026 15:35

- **[fa6b172](https://github.com/huyvu2512/youtube-customizer/commit/fa6b17235473bf3d73c0141be7934db30402af20)** Sửa triệt để lỗi không hiển thị logo Premium.

## v2.5.1 — 21/09/2026 15:08

- **[97aa0c6](https://github.com/huyvu2512/youtube-customizer/commit/97aa0c6d63e64da9b8787e91d4020b459b786010)** Sửa nút cài đặt bị nhảy khi tải khung chờ, lỗi hiện hai logo và khoảng cách logo.

## v2.5 — 21/09/2026 14:55

- **[e4e9ab8](https://github.com/huyvu2512/youtube-customizer/commit/e4e9ab8a1f0683b74d232eb3eaad54eab8ae4e66)** Chuẩn hóa khoảng cách logo trên thanh đầu trang, sửa lỗi đè mã quốc gia và hỗ trợ ẩn video ưu tiên hội viên.

## v2.4 — 21/09/2026 14:42

- **[0b3185b](https://github.com/huyvu2512/youtube-customizer/commit/0b3185bb8ec853d3ceee4363f34d66e30452cd26)** Thêm tùy chọn ẩn video hội viên và mục Khám phá chủ đề.

## v2.3 — 21/09/2026 14:32

- **[1d868e4](https://github.com/huyvu2512/youtube-customizer/commit/1d868e4f280140fce40720d98cd2db4931c599d8)** Giữ mã quốc gia trên logo Premium và đồng bộ màu theo giao diện.
- **[378027b](https://github.com/huyvu2512/youtube-customizer/commit/378027b28210e58d23462c7c682890845b7151e8)** Cập nhật biểu tượng bánh răng cài đặt theo phong cách Lucide.
- **[1e86a56](https://github.com/huyvu2512/youtube-customizer/commit/1e86a568787b4d39e76b40f974a089db6d3d28f4)** Tự động đổi màu logo Premium theo giao diện sáng hoặc tối theo thời gian thực.

## v2.2 — 17/09/2026 06:43

- **[2915ae5](https://github.com/huyvu2512/youtube-customizer/commit/2915ae53dd06d4a6ea0e6be4c5fefc06ffffa9bd)** Dọn chú thích hướng dẫn cài đặt trong `tampermonkey.user.js`.
- **[8616792](https://github.com/huyvu2512/youtube-customizer/commit/861679200d54a0e187cd41b389fb11988b230812)** Thêm huy hiệu đếm lượt truy cập vào README.
- **[4839cb6](https://github.com/huyvu2512/youtube-customizer/commit/4839cb6a57236eeaf99aa35ef68d780ed5b5c5fa)** Cập nhật menu cài đặt, ẩn trò chơi Playables, tối ưu trò chuyện trực tiếp và ngăn kẹt khi phóng to.

## v2.1 — 16/09/2026 19:13

- **[dc0113f](https://github.com/huyvu2512/youtube-customizer/commit/dc0113fc4e1e53f5a1bbe2ad3e127a299224f942)** Thêm `.gitignore` để bỏ qua các tệp thử nghiệm cục bộ.
- **[9cc4028](https://github.com/huyvu2512/youtube-customizer/commit/9cc40285b8ee8a91555c7713c5379c3d48dabe2a)** Sửa lỗi lưới bốn video và vị trí nút cài đặt trên thanh đầu trang.
- **[a3a4011](https://github.com/huyvu2512/youtube-customizer/commit/a3a401194c4e981000e5e2bcf71d6d2f64daa4f8)** Thêm nút huy hiệu cài đặt nhanh tập lệnh vào README.
- **[bf3d3bf](https://github.com/huyvu2512/youtube-customizer/commit/bf3d3bf3b120f3723ea52202056c06ebd31edc99)** Thêm giấy phép MIT và cập nhật huy hiệu trong README.
- **[4964ee0](https://github.com/huyvu2512/youtube-customizer/commit/4964ee0a9a3164b26076874c8e9e8c5f535b5829)** Chuẩn hóa README theo mẫu, hạn chế biểu tượng và trình bày chuyên nghiệp hơn.
- **[81f9126](https://github.com/huyvu2512/youtube-customizer/commit/81f9126cfe372fafeaceda5a03edb41ee079271b)** Thêm menu cài đặt nhanh theo giao diện YouTube và tính năng làm sạch ô tìm kiếm.

## v2.0 — 16/09/2026 18:56

- **[6a9ff02](https://github.com/huyvu2512/youtube-customizer/commit/6a9ff023dad8d1d40533e835098b50fc21473bc9)** Tối ưu hiệu năng, cập nhật giao diện lưới bốn cột và gỡ tính năng bỏ qua quảng cáo.
- **[2bb85bb](https://github.com/huyvu2512/youtube-customizer/commit/2bb85bbb5beb403adf8a786b678da10799abaa59)** Cải tiến cơ chế cuộn cưỡng bức khi tìm kiếm để khắc phục triệt để hiện tượng trôi trang.
- **[3d1cddb](https://github.com/huyvu2512/youtube-customizer/commit/3d1cddb844e269e6c5896f9b246eeb6c5c6a52eb)** Dọn dẹp dòng trống thừa ở cuối tệp `tampermonkey.user.js`.
- **[d72726b](https://github.com/huyvu2512/youtube-customizer/commit/d72726b9b7b6ebd7566a14b12738b2fbbc46256a)** Tối ưu lắng nghe sự kiện tìm kiếm định kỳ để duy trì tính năng cuộn ổn định.
- **[67b6d79](https://github.com/huyvu2512/youtube-customizer/commit/67b6d795bbdb4d962494c0bcb81ee609b849da51)** Bổ sung tự động cuộn lên đầu trang khi nhấn Enter trong ô tìm kiếm.
- **[518bc98](https://github.com/huyvu2512/youtube-customizer/commit/518bc98c99ec5e1f3aee8c8ee81743d0a168064e)** Cập nhật tài liệu README.md mô tả tính năng cuộn khi tìm kiếm và ẩn chuột khi tua video.
- **[25b3e5f](https://github.com/huyvu2512/youtube-customizer/commit/25b3e5f8d36cea22a6c3fe0f35bef41bf748a36c)** Ẩn con trỏ chuột khi tua video và thêm tự động cuộn lên đầu khi nhấp nút tìm kiếm.
- **[e10e393](https://github.com/huyvu2512/youtube-customizer/commit/e10e393cf8d1bbce169ca3e715e07a9cad5ccfb4)** Cập nhật biểu tượng tập lệnh sang favicon chính thức của YouTube qua Google Favicon API.
- **[d234455](https://github.com/huyvu2512/youtube-customizer/commit/d23445548dd7daf5954a3777f29dca17f14c9363)** Thêm khuyến nghị và hướng dẫn cài đặt uBlock Origin Lite vào README.md.
- **[f61fb61](https://github.com/huyvu2512/youtube-customizer/commit/f61fb61014e6fa5ebb142137a433a6ca047c9903)** Chỉnh sửa README, bổ sung thông tin về YouTube Customizer.
- **[b5a81e1](https://github.com/huyvu2512/youtube-customizer/commit/b5a81e1b1198977ff3be33bb917abd4777c5f44f)** Nâng số phiên bản lên 2.0 và đổi tên chính thức thành YouTube Customizer trong metadata.

## v1.7 — 18/05/2026 21:52

- **[57614d1](https://github.com/huyvu2512/youtube-customizer/commit/57614d191b74feb676ff22a7319e53051e5b0e1b)** Hoàn thiện hệ thống CSS chống tụt FPS, tối ưu cuộn trang và kích hoạt sự kiện qua CSS Animation.
- **[54153df](https://github.com/huyvu2512/youtube-customizer/commit/54153df725847d55b2282996a4e074510e842b26)** Tinh chỉnh tài liệu README và chuẩn hóa cơ chế điều khiển phím tắt 2 tay kết hợp Zero-Overhead.

## v1.6 — 18/05/2026 22:10

- **[4827533](https://github.com/huyvu2512/youtube-customizer/commit/482753337a275e39affcfa2830ebb537354d8cd9)** Bổ sung phím tắt tay trái A-S-D, ép tắt Ambient Mode chống lag và tích hợp công nghệ Zero-Overhead.
- **[a2ddee0](https://github.com/huyvu2512/youtube-customizer/commit/a2ddee02ac1800c9048fed597729b1862e8e2c3d)** Tinh chỉnh bộ chọn (selector) phần tử logo để khôi phục logo Premium chính xác hơn.
- **[f15ae08](https://github.com/huyvu2512/youtube-customizer/commit/f15ae08613573bceb9ff8e37ea19e21115d280b3)** Bổ sung tính năng tự động ẩn khu vực video Shorts và banner quảng cáo trên trang chủ.

## v1.5 — 12/04/2026 23:33

- **[04829d6](https://github.com/huyvu2512/youtube-customizer/commit/04829d67f4721b378c1aca9fc9304fe9b58fd050)** Tái cấu trúc hàm khởi tạo logo chạy độc lập ngay khi nạp script.
- **[dece510](https://github.com/huyvu2512/youtube-customizer/commit/dece5106c82bc46047bde61d68593f09309f951d)** Tự động dọn dẹp các thông báo khuyến mãi, khảo sát rác và đề xuất mua YouTube Premium.
- **[43231ed](https://github.com/huyvu2512/youtube-customizer/commit/43231edcfd0c830afff620a4c2bacb1d5ef9f7bf)** Thêm hiệu ứng chống nháy logo, chế độ ẩn màn hình quảng cáo tàng hình và tự dẹp cảnh báo chặn quảng cáo.

## v1.4 — 12/04/2026 22:55

- **[bec64bf](https://github.com/huyvu2512/youtube-customizer/commit/bec64bf3919a05cb5ae5a3bf16f3862638ab6309)** Tối ưu hóa điều khiển âm lượng qua API YouTube Player và cải tiến cơ chế bỏ qua quảng cáo an toàn.
- **[2f9a0aa](https://github.com/huyvu2512/youtube-customizer/commit/2f9a0aa4ae29742083177f0d5d843faf817c40cc)** Mở rộng cụm phím Numpad điều khiển âm lượng, phát/dừng và nâng cấp thuật toán bỏ qua quảng cáo siêu tốc.
- **[2b75442](https://github.com/huyvu2512/youtube-customizer/commit/2b75442632606a8ddfdaea8045e0259b0fe9423d)** Nâng số phiên bản lên 1.4 và cập nhật mô tả tính năng mới trong `tampermonkey.user.js`.

## v1.3 — 12/04/2026 22:30

- **[8df8449](https://github.com/huyvu2512/youtube-customizer/commit/8df8449a5ad6ee2f4aa7d23df351fff6d9442d2d)** Bổ sung tính năng tự động nhấn "Có" khi YouTube hiển thị thông báo tạm dừng "Tiếp tục xem?".
- **[dee7d79](https://github.com/huyvu2512/youtube-customizer/commit/dee7d7908a3871c82072f5fb3e4dc232bcbd4b8e)** Nâng số phiên bản lên 1.3 trong tệp nạp `tampermonkey.user.js`.

## v1.2 — 24/10/2025 14:18

- **[b9544f4](https://github.com/huyvu2512/youtube-customizer/commit/b9544f4323f76dc1565c9885917f4143e4937402)** Đồng bộ lại số phiên bản 1.2 trong metadata của `youtube_customizer.js`.
- **[8901a13](https://github.com/huyvu2512/youtube-customizer/commit/8901a1306725c99ff432e6e04684d8ec9578a23b)** Thêm mục ủng hộ tác giả và lời kêu gọi đóng góp sao GitHub vào README.md.
- **[de558d1](https://github.com/huyvu2512/youtube-customizer/commit/de558d1370e155301a80bd979e63de32ecbb2d5b)** Lược bỏ phần giải thích kỹ thuật và cam kết phi lợi nhuận để tinh gọn README.md.
- **[a60167d](https://github.com/huyvu2512/youtube-customizer/commit/a60167dc36fdc9b8c2c6e5c37cabbd1e498314f2)** Cập nhật lại liên kết ảnh minh họa giao diện bằng tệp đính kèm người dùng trong README.md.
- **[491f6ba](https://github.com/huyvu2512/youtube-customizer/commit/491f6baeb0ee6f8666afa5d65d730f98f6933d3b)** Cập nhật đường dẫn ảnh chụp màn hình minh họa giao diện trong README.md.
- **[233fa6b](https://github.com/huyvu2512/youtube-customizer/commit/233fa6b430ed0894a795a509694c9412d9a8050f)** Đồng bộ và xác nhận mã nguồn `youtube_customizer.js`.
- **[4f4ab64](https://github.com/huyvu2512/youtube-customizer/commit/4f4ab649c89e884a6bde35618dce2d051d7d2fa5)** Chờ sự kiện DOMContentLoaded trước khi áp dụng CSS lưới 4 cột để tránh lỗi tải trang.

## v1.1 — 21/10/2025 15:15

- **[0dda497](https://github.com/huyvu2512/youtube-customizer/commit/0dda49748fd411e3dce9fb574acdcab749c3bd4e)** Tích hợp đồng thời logo Premium và cơ chế chèn CSS lưới 4 cột video ngay khi tải trang.

## v1.0 — 09/12/2025 14:53

- **[541fc31](https://github.com/huyvu2512/youtube-customizer/commit/541fc3133f71b4031e40c80f7cf1d8d48ec417b8)** Thêm tính năng tua video bằng Numpad, ẩn thanh điều khiển khi tua, tự động bỏ qua quảng cáo và chống kẹt toàn màn hình.
- **[6ae932c](https://github.com/huyvu2512/youtube-customizer/commit/6ae932c88384c97dc131ee44f927e295d17d9551)** Cập nhật liên kết cài đặt script thành chữ thường đồng bộ trong README.md.
- **[d8eefae](https://github.com/huyvu2512/youtube-customizer/commit/d8eefaef5dbf734d4c605c06f384059709330146)** Sửa chữ hoa thành chữ thường trong đường dẫn URL @require của `tampermonkey.user.js`.
- **[8c9e916](https://github.com/huyvu2512/youtube-customizer/commit/8c9e9166ef65a7db30f8c07b962367dfc9e8e89d)** Tạm gỡ bỏ xử lý cuộn trang khi click logo để tối ưu độ tương thích.
- **[d37ce87](https://github.com/huyvu2512/youtube-customizer/commit/d37ce87a8c69ee94a8b9851203c258cfc1a364ea)** Thêm tính năng tự động cuộn lên đầu trang khi nhấp vào logo YouTube.
- **[a9b131f](https://github.com/huyvu2512/youtube-customizer/commit/a9b131f19b55d7ac0421b8a53e38979d64cd327c)** Bổ sung lại phần hướng dẫn cài đặt và sử dụng vào README.md.
- **[ac9619d](https://github.com/huyvu2512/youtube-customizer/commit/ac9619d0334ef1166f8b230af1913d01a23a24a7)** Dọn dẹp và tổ chức lại nội dung tài liệu trong README.md.
- **[6b4125e](https://github.com/huyvu2512/youtube-customizer/commit/6b4125e66a56dbd084b7866f907848bc9cc9f16a)** Chuẩn hóa URL biểu tượng chính thức cho tập lệnh trong `tampermonkey.user.js`.
- **[0854bed](https://github.com/huyvu2512/youtube-customizer/commit/0854bedf2bd4a8f2020913c049483e16d268d7d6)** Cập nhật lại đường dẫn biểu tượng script trong `tampermonkey.user.js`.
- **[2355e8f](https://github.com/huyvu2512/youtube-customizer/commit/2355e8fb966629bd1fbdbe318281308abce03a23)** Thay đổi URL biểu tượng script sang avatar tài khoản GitHub của tác giả.
- **[d82c3af](https://github.com/huyvu2512/youtube-customizer/commit/d82c3af0c72a2a0f0e0390d5bb6cc6ba4140f6af)** Cập nhật URL biểu tượng script sang kho lưu trữ ảnh đính kèm GitHub.
- **[42fa28c](https://github.com/huyvu2512/youtube-customizer/commit/42fa28c24a6c5a48f653b8d00343da0f52e23d0e)** Khôi phục logic thay thế logo YouTube Premium dạng userscript độc lập.
- **[1f7100f](https://github.com/huyvu2512/youtube-customizer/commit/1f7100fd96060f85d09cc5fe9d10caa8b7c947af)** Tạm thời tinh gọn tập lệnh, chỉ giữ lại định kiểu hiển thị lưới 4 cột bằng GM_addStyle.
- **[35ce903](https://github.com/huyvu2512/youtube-customizer/commit/35ce903a03d7f9feb742da92996a6b3e282f86ee)** Tích hợp cơ chế thay thế logo YouTube Premium dạng SVG và kiểm tra trạng thái đăng nhập.
- **[503fb8a](https://github.com/huyvu2512/youtube-customizer/commit/503fb8a3e2cad2f47534007cd9164168c5d36af6)** Tối ưu xử lý TrustedHTML bypass tránh xung đột trên trình duyệt nhân Chromium.
- **[32c33b6](https://github.com/huyvu2512/youtube-customizer/commit/32c33b64dce478be7f6d75d9d13fd4923e9b3153)** Cập nhật README với thông tin và hướng dẫn chi tiết về dự án.
- **[708a683](https://github.com/huyvu2512/youtube-customizer/commit/708a6835086eaf437d07e21f16c8713e7fd73a32)** Chỉnh sửa nút cài đặt trong README.md trỏ về tệp loader `tampermonkey.user.js`.
- **[2681023](https://github.com/huyvu2512/youtube-customizer/commit/26810239c6834cc7db44dfe8b8333361c671d045)** Khắc phục lỗi Trusted Types trên Chrome/Chromium và chuẩn hóa hàm thay đổi logo.
- **[3069a38](https://github.com/huyvu2512/youtube-customizer/commit/3069a38abcd02120e05708cfad874a85c3633e00)** Cập nhật liên kết cài đặt script và thông tin liên hệ tác giả trong README.md.
- **[425663d](https://github.com/huyvu2512/youtube-customizer/commit/425663d2e6075315fdc807f4245b2160d4fc9880)** Sửa lại URL @require trong `tampermonkey.user.js` trỏ chính xác về `youtube_customizer.js`.
- **[27aaf14](https://github.com/huyvu2512/youtube-customizer/commit/27aaf148014dc0d415256da299802e0d9d247b7f)** Cập nhật thông tin tác giả, badge phiên bản 1.0 và liên kết cài đặt trong README.md.
- **[533b369](https://github.com/huyvu2512/youtube-customizer/commit/533b3692265fafd71542d0ab5867d427b782cd22)** Tối giản metadata trong `tampermonkey.user.js` và điều chỉnh đường dẫn @require.
- **[4f878b6](https://github.com/huyvu2512/youtube-customizer/commit/4f878b65297673ad4b494425e020b9d26a430960)** Đổi tên `YouTube-Customizer.user.js` thành `tampermonkey.user.js`.

## Giai đoạn khởi đầu — 16/10/2025 17:29

- **[addc42f](https://github.com/huyvu2512/youtube-customizer/commit/addc42ff437892342d229102efe1f360d674a0cc)** Cập nhật đường dẫn URL kho lưu trữ và metadata trong tập lệnh tải `YouTube-Customizer.user.js`.
- **[f293159](https://github.com/huyvu2512/youtube-customizer/commit/f293159515cf8160f6d5d0edbb0d83c0be0e424c)** Xác nhận và đồng bộ tệp tải `YouTube-Customizer.user.js`.
- **[960c5f1](https://github.com/huyvu2512/youtube-customizer/commit/960c5f1e3b239c76f65e2ffdfb279c7c123b43e6)** Cập nhật phần mô tả chức năng của tệp logic `youtube_customizer.js`.
- **[e11f44f](https://github.com/huyvu2512/youtube-customizer/commit/e11f44f8c22153e6166d1319cefdaf3427f190ed)** Bổ sung ghi log hệ thống và tùy chọn số cột hiển thị cho YouTube Customizer.
- **[6e37772](https://github.com/huyvu2512/youtube-customizer/commit/6e3777215e1af8156410f0845267c7c03eb58d1b)** Điều chỉnh lại số phiên bản về 1.0 trong metadata của `YouTube-Customizer.user.js`.
- **[9402bbd](https://github.com/huyvu2512/youtube-customizer/commit/9402bbd1e896d0b1653fe85427fd2cfab1bd7733)** Tách riêng file nạp `YouTube-Customizer.user.js` dạng loader và xóa mã gộp cũ.
- **[36ca9d0](https://github.com/huyvu2512/youtube-customizer/commit/36ca9d0c9ab5e2d53485f900f0865d79f9a3ed48)** Đổi tên `tampermonkey.user.js` thành `youtube_customizer.js`.
- **[3fa8d9a](https://github.com/huyvu2512/youtube-customizer/commit/3fa8d9ae7dd6203a82072c9980cf8e1cd957f777)** Cải thiện tùy biến logo YouTube và bổ sung debug logging.
- **[c602a2f](https://github.com/huyvu2512/youtube-customizer/commit/c602a2f0e94bf037ab58311b3f22aa87735bfd42)** Chuyển đổi `youtube.js` thành loader nạp script ngoài qua @require và cập nhật version 2.0.
- **[7afd5cd](https://github.com/huyvu2512/youtube-customizer/commit/7afd5cd89e890c4de089caa2256b6909d6a0f0d4)** Tải lên mã nguồn ban đầu của tập lệnh đổi logo Premium và hiển thị lưới 4 cột video.
- **[44dcb53](https://github.com/huyvu2512/youtube-customizer/commit/44dcb53eb9ae279e8da83dcf68d4c52d6a20dc85)** Khởi tạo kho mã nguồn.
