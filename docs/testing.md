# Kết quả kiểm thử v25 Online World

Ngày kiểm tra 26–27/12/2026 UTC. Môi trường development cách ly, Node 24, PostgreSQL 17, Supabase CLI 3.8.0, Colyseus, Vite và Chromium WebGL. Máy thử chia sẻ giới hạn 4 vCPU, 16 GiB RAM và render phần mềm. Các bài API, WebSocket và cloud save dùng dịch vụ local thật. Các tài khoản QA được tạo riêng và dọn sau lượt chạy. Kết quả đo gameplay và tải là của development. Phần Supabase staging bên dưới ghi riêng các kiểm tra trực tuyến.

## Phạm vi đã chạy

| Hạng mục | Kết quả quan sát |
| --- | --- |
| Mã và build | ESLint, TypeScript client và server, Vite, esbuild đạt. npm audit báo 0 lỗ hổng ở lần kiểm tra. Bốn workflow qua actionlint, các script shell qua kiểm cú pháp. Có cảnh báo bundler về directive của dependency |
| Database | Migration `20261226171028` khớp database thử. Dry run không còn migration. Lint schema game và advisors không tìm thấy lỗi. Kiểm role runtime hai lần trong transaction, cấm kế thừa, đọc Auth trực tiếp, mở khóa, sửa audit và biên nhận |
| Tài khoản | Đăng ký email, từ chối tài khoản chưa xác minh, Mailpit, PKCE, refresh, thu hồi phiên, quên và đổi mật khẩu, đăng nhập lại, username không trùng, chặn tài khoản |
| Online | Kiểm tra phòng theo sức chứa, player presence, tìm kiếm, thay ngoại hình, emote, mời và thu hồi, chat riêng và theo phòng, kết bạn, từ chối, xóa bạn, báo cáo, chặn và bỏ chặn |
| Garage | Chủ riêng, người được mời, truy cập public, đổi riêng tư, đẩy người hết quyền ra, cập nhật công khai, ẩn dữ liệu riêng, từ chối khách sửa tài sản, chừa ghế chủ |
| Save v23 | Từ chối dữ liệu lỗi, không cho runtime tự duyệt, so digest bản private, đồng thời nhập và gửi lại, xác minh các bảng liên quan. Một hồ sơ 3 PC và kho được chuyển trong Chromium. JSON gốc giữ nguyên. Thử tải tệp từ trang xuất không phát request ra ngoài |
| Gameplay | Mô phỏng đồng hồ kiểm soát qua 142 lệnh đã nhận. API theo thời gian thực qua 140 lệnh đã nhận ở lượt cuối. Số lần pulse có thể thay đổi theo thời gian thực. Có thêm các lệnh bị từ chối theo thiết kế |
| Gameplay chi tiết | Mua và nhận hàng, kho, lắp máy, cắm dây, PSU, POST, BIOS, cài Aurora, giao diện, huấn luyện 30 epoch, tạm dừng và tiếp tục, thư, hợp đồng chỉ trả một lần, thu nhập AI cá nhân và dừng, ổ điện, đổi máy, tải lại và tạo màn mới |
| Giao dịch | Năm yêu cầu song song dùng cùng UUID chỉ ghi một đơn. Hai mã khác nhau cùng revision chỉ một mã thắng. Kiểm tra không đủ tiền, hành động sai, không thể đặt số dư, thời gian và tiến trình từ client |
| Bảo vệ | Từ chối phiên không hợp lệ, sai origin, vé WebSocket không tồn tại, khai sai người gửi, nhảy vị trí ngoài giới hạn, spam chat và tài khoản thiếu Garage. Thử khóa khi đang chơi. Cả 18 bảng có RLS. Role trình duyệt không đọc hoặc cập nhật được save |
| Sự cố | SIGTERM đợi đơn đang ghi rồi đóng phòng. Dừng cứng trước commit và thử lại. Ngắt đường đến DB làm readiness trả lỗi và chặn ghi. Khôi phục DB và một phòng bị lỗi vẫn giữ revision |
| Khôi phục | Dump và mã hóa GPG, giải mã, phục hồi 18 bảng vào database tạm, đối chiếu RLS, biên nhận, số dư và đơn hàng. Tải lại đối tượng Storage thiếu, lần hai không ghi đè, phát hiện cả dump và JSON hỏng |
| Container và kiểm tra phát hành | Build Docker Node 24 sau khi nạp cache dependency, chạy UID 1000, kiểm readiness và mua hàng qua container. Probe API, CSP, SPA, URL asset, revision và phiên WebSocket đăng nhập thật trên Vite preview local |
| Trình duyệt | Xác minh tài khoản, nhân vật, hai phiên chat và thăm, khách bị giới hạn, mua hàng, offline bị chặn, kết nối lại. Năm người trong cùng phòng gồm một browser và bốn client Colyseus điều khiển được. Một browser lắp 8 món, 7 kết nối, POST, cài trên ổ M.2, vào Desktop 3D và tải lại save |

Các bài có chữ staging trong tên đã chạy thử đường đi **ở development**. Chưa chạy workflow trên GitHub hoặc gắn domain. Xem [các bước trước khi phát hành](deployment.md).

## Hồi quy v23

Đã ghi nhận kết quả đạt cho 37/37 bài riêng biệt qua các lượt chạy, gồm 15 bài quy tắc và 22 bài trình duyệt. Dùng `tests/legacy-build.mjs` để chạy bộ cũ với dữ liệu v23 trong bản riêng. Build này không phát hành. Các bài cũ kiểm logic và giao diện gốc. Việc lưu và phân quyền online được kiểm riêng ở trên.

- Quy tắc gồm collisions, orders, ai, assembly, audio, aurora, business, fleet, hands, infrastructure, os, outlets, personal, power, workshop.
- Trình duyệt gồm smoke, audio-decode, ai, assembly, audio, aurora, boot, business, catalog, fleet, geometry, hands, infrastructure, models, new-game, os, outlets, personal, resolution, shop, visual, workshop.
- Có một lượt đo suy giảm âm thanh theo khoảng cách sát ngưỡng bị trượt khi máy bận. Bài `audio-decode` qua khi chạy lại, giữ nguyên ngưỡng. Một lượt gắn dây tự động gửi cả chuỗi quá nhanh và nhận HTTP 429. Bài tích hợp nay để tối thiểu 400 ms giữa thao tác, không nới giới hạn server. Hai cảnh 3D cùng GPU phần mềm từng trễ khung hình đầu. Bài nhiều người dùng tách từng tiến trình Chromium.

- Khi kiểm tra lại từ ZIP, một lượt test nhắc hạn đọc nhầm tiêu đề của đề nghị mới đến cùng phút. Bài `business-rules` hiện kiểm cả hai thứ tự thư, đối chiếu đúng ID hợp đồng, thời điểm và số lần gửi. Logic hợp đồng, lịch gửi thư và mức thanh toán trong game giữ nguyên.

## Tải đồng thời

[Dữ liệu gốc của lượt đo riêng](load-development.json) gồm số mẫu, trung vị, p95, cực đại và thời gian từng đợt. Máy phát tải, server và Supabase cùng chạy trên một máy. Mỗi mức tăng dần số người từ mức trước. Cột vào phòng chỉ tính nhóm mới. Mỗi mức thử ngắt rồi kết nối lại một người, thời gian có gồm 90 ms chờ. Độ trễ input tính đến frame phản hồi có xác nhận. Hz là nhịp cập nhật mạng, không phải FPS đồ họa.

| Người | Phòng | Vào phòng p95 | Số input | Xác nhận p95 | Nhịp trung vị | Kết nối lại |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 8 | 1 | 98,14 ms | 520 | 48,38 ms | 20,06 Hz | 156,24 ms |
| 40 | 5 | 137,01 ms | 2.600 | 51,67 ms | 19,73 Hz | 187,90 ms |
| 80 | 10 | 230,83 ms | 5.200 | 52,22 ms | 19,81 Hz | 199,64 ms |
| 200 | 25 | 145,97 ms | 13.000 | 57,04 ms | 19,71 Hz | 145,51 ms |

Sau khi chuyển sang 200 Garage riêng, mỗi người đặt một đơn $6. p95 của 200 đơn đồng thời là **419,51 ms**. Gửi lại 200 mã cũ có p95 **345,68 ms**. Năm đợt 200 nhịp nền và kiểm lại 200 hồ sơ đều giữ đúng một đơn, $1,494 và revision 6. Đã kiểm tra Garage 6 chỗ khi chủ ra vào. Bài thử xóa tài khoản tạm sau khi chạy.

Trong một lượt đầu cạnh tranh CPU với việc render 3D, p95 mua hàng lên khoảng 4,73 giây. Đã gom cập nhật save và biên nhận vào một lượt SQL, chỉ cập nhật hàng thay đổi và đo lại khi tách công việc render. Hai điều kiện khác nhau, không quy toàn bộ cải thiện cho thay đổi mã. Mỗi mức vận động khoảng 3,2 giây. Đây là thử tải ngắn, chưa có đo ổn định nhiều giờ, nhiều vùng, độ trễ Internet, hạn mức Auth hosted hay dữ liệu người chơi lớn. Không coi 200 là công suất production.


## Tải đồng thời tại World và Garage

[Lượt đo hỗn hợp](load-mixed.json) giữ 40 người trong 5 phòng chung và 80 chủ cùng 80 khách trong 80 Garage. Mỗi người tiếp tục gửi input khi các chủ ghi dữ liệu và nhóm World trò chuyện. Thử 60 nhịp, gồm 6 lần đổi trạng thái đèn tại mỗi Garage, đi qua nhiều chu kỳ kiểm tra quyền tự động. Cuối lượt, bài thử đối chiếu revision, trạng thái đèn, số dư và số đơn còn trên server.

| Quan sát | Kết quả |
| --- | ---: |
| Thời gian hoạt động sau khi chia phòng | 60,15 giây |
| Người chơi rớt kết nối trong đoạn đo | 0 |
| Số input đã gửi | 232.800 |
| Nhịp đồng bộ trung vị | 19,10 Hz |
| Thời gian đến xác nhận input p95 | 58,26 ms |
| Lệnh ghi khớp revision | 4.800 |
| Độ trễ ghi trung vị / p95 | 126,50 / 289,22 ms |
| Tin nhắn phòng / thay đổi đèn khách nhìn thấy | 30 / 480 |
| Hồ sơ chủ đã đối chiếu | 80 / 80 |

Bảng trên lấy từ lượt không chạy đồng thời cảnh WebGL. Lượt đầu khởi chạy khi Chromium vẫn thử PC Builder có 4.800 lệnh ghi, 0 người rớt mạng, trung vị 17 Hz và p95 ghi 808,28 ms. Có lúc pool phải xếp hàng. Tải thử gửi các lệnh của 80 chủ cùng lúc. Nên kiểm tra lại độ trễ, hàng đợi DB và nhịp mạng với dữ liệu thực tế tại staging trước khi quyết định số người cho phép.

## Kiểm tra đóng gói và phát hành

Đã giải nén ZIP vào thư mục sạch và cài dependency từ lockfile. Build lại với bốn biến công khai local cho ra cùng nội dung với `dist/` và `server-dist/index.mjs` trong gói. Trong bản giải nén riêng, đã chạy cấu hình staging và production với hostname dành cho kiểm thử và khóa mẫu. Script đóng dấu, kiểm tra branch, quy tắc CSP, địa chỉ API trong bundle, và so SHA giữa hai phía đều qua. Đây là thử cấu hình tại máy phát triển. Chỉ sau khi có các dịch vụ thật mới có thể kiểm tra đường đi DNS, TLS và phiên đăng nhập ngoài Internet.

## Supabase staging

Ngày 27/12/2026 đã khởi tạo một project Supabase riêng tại Singapore và kiểm tra PostgreSQL 17.12. Có 18 bảng trong schema game, 18 bảng bật RLS, 18 policy cho role máy chủ. Không bảng nào cấp quyền trực tiếp cho hai role trình duyệt. Login máy chủ có thể chuyển role và không kế thừa quyền ghi. Role máy chủ không được mở khóa tài khoản, đọc auth.users hoặc sửa biên nhận và nhật ký. Một phiên giả bị từ chối. Security và Health Advisors không có cảnh báo. Performance Advisors chỉ báo một chỉ mục chưa dùng khi cơ sở dữ liệu trống.

Đã tạo bucket riêng `garage-imports` giới hạn JSON 4 MiB. Xác nhận qua HTTPS rằng đăng ký email được bật và tự động xác minh bị tắt. REST từ chối chọn schema game với khóa công khai. Đã đối chiếu SHA-256 của migration khởi tạo staging với nội dung SQL của bản nguồn và chạy test trên thư mục tạm. Chưa thử gửi email qua SMTP trên Internet hoặc chạy ứng dụng trên Railway và Cloudflare Pages.

## Chạy lại

Chỉ dùng dữ liệu thử được phép dọn. Cài stack, Node và CLI theo [README](../README.md), chạy từ thư mục dự án. Cài trình duyệt và các công cụ hệ thống trước khi chạy.

```sh
npx --no-install playwright install chromium
export CHROMIUM="$(node --input-type=module -e "import {chromium} from 'playwright';console.log(chromium.executablePath())")"
npm run lint
npm run typecheck
npm run test:unit
npm run build
npm run build:server
bash scripts/ci-test.sh
npm run test:browser
```

`ci-test.sh` mở server build và Vite preview ở cổng 2567 và 5173. Cần hai cổng trống, thêm cổng phục vụ bài phục hồi, Docker, GnuPG và quyền tạo database tạm của Supabase local. Nếu thiếu thư viện Chromium trên Ubuntu, dùng `npx --no-install playwright install --with-deps chromium`. Chạy các tác vụ nặng lần lượt. Ảnh mới nằm ở `artifacts/online`. Có thể chạy riêng `npm run test:online-ui`, `npm run test:showcase` và `npm run test:desk` khi hai service đã sẵn sàng.

Để đo riêng, dùng stack local trống không có người chơi hoặc tác vụ render khác. Ở terminal thứ nhất chạy bản server đã build, ở terminal thứ hai chạy tải.

```sh
PORT=2577 node --env-file=server/.env.local server-dist/index.mjs
# Terminal thứ hai
PORT=2577 LOAD_SIZE=200 npm run test:load
# Chạy lại kèm 60 nhịp hoạt động đồng thời ở development
PORT=2577 LOAD_SIZE=200 LOAD_MIXED=1 npm run test:load
```

Chỉ chạy tải ở staging sau khi kiểm tra quota, cho phép tạo tài khoản QA và có một môi trường staging riêng trống. Client thử từ chối production. Các cờ `ALLOW_STAGING_TESTS` và `ALLOW_STAGING_LOAD` không được đặt trên máy chủ trong vận hành bình thường.

## Chưa xác minh ở dịch vụ thật

- Để mở dịch vụ cần repository và domain của game, Cloudflare Pages, Railway, project Supabase production tách biệt với staging, SMTP, secret triển khai, tài khoản QA và thiết lập duyệt production.
- Chưa kiểm TLS của các domain game, giới hạn và hóa đơn nhà cung cấp, cảnh báo trực, R2, backup tự động của gói hoặc diễn tập PITR hosted.
- Save cũ chưa ký số cần người có thẩm quyền đối chiếu. Hàng đợi duyệt dùng CLI. Báo cáo cộng đồng lưu để xử lý qua kênh quản trị. Hạ tầng chạy một process, chưa có failover nhiều máy.
- Cần thử tải kéo dài và theo dõi thời gian lưu lịch sử giao dịch trước khi mở quy mô lớn. Xem [sổ tay phục hồi](recovery.md).

