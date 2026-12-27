# BUILD AN AI · Online World v25

Game mô phỏng lắp máy và phát triển AI trên nền gameplay v23. Người chơi đăng ký, xác minh email, tạo nhân vật, vào Aera Exchange rồi mở Garage riêng. Mỗi phòng chung có tối đa 8 người. Garage mặc định chứa 6 người, giữ 1 chỗ cho chủ. Người ghé thăm cũng phải có tài khoản đã xác minh.

Bản này cần cả trình duyệt, server và Supabase. Sau khi mất kết nối, cảnh chơi đóng. Khi kết nối lại, client tải phiên bản đã commit từ PostgreSQL. Không có chế độ chơi cục bộ bằng cách mở `index.html`.

## Chơi thử qua Internet

Mở [v25 Online World trên Cloudflare Pages](https://build-an-ai-staging.pages.dev/) bằng trình duyệt hỗ trợ WebGL 2. Mỗi người cần một tài khoản riêng đã xác minh. Khi dùng dịch vụ email mặc định của Supabase, chỉ thành viên nhóm dự án nhận được thư xác minh và đặt lại mật khẩu. Không dùng mật khẩu của dịch vụ khác để thử game.

Máy chủ thử nghiệm chạy bằng hạn mức miễn phí, có thể ngủ khi vắng người. Tài khoản và dữ liệu ở đây tách riêng với bản chạy trên máy cá nhân và môi trường chính thức.

## Mở game từ ZIP

Giải nén cả thư mục `build-an-ai-v25`. Cài Node.js 24 kèm npm, mở Docker Desktop hoặc Docker Engine rồi chạy **Choi-game.cmd** trên Windows hoặc **npm run play** trong thư mục game trên macOS và Linux. Vẫn có thể dùng `Choi-game.py` khi đã cài Python 3.9 trở lên. Xem [hướng dẫn đi kèm](HUONG-DAN.txt).

Trình mở tự cài thư viện từ lockfile, chuẩn bị Supabase local, chạy server cùng bản web và mở trình duyệt. Lần đầu cần Internet và dung lượng trống cho Docker. Mở [Mailpit](http://127.0.0.1:54324/) để nhận thư xác minh của môi trường này. Việc tải tệp không cần đăng nhập. Game sử dụng tài khoản riêng trên server. Môi trường trên máy của bạn tách riêng với dữ liệu trên máy khác và dịch vụ production.

## Khởi chạy trên máy phát triển

Cần Node.js 24.x, npm, Docker đang chạy, Supabase CLI 3.8.0 và trình duyệt WebGL 2. Có thể cài CLI ở thư mục riêng với `npm install --prefix "$HOME/.local/build-ai-cli" --no-save supabase@3.8.0` rồi thêm `$HOME/.local/build-ai-cli/node_modules/.bin` vào PATH. Chạy các lệnh dưới đây tại thư mục có `package.json`. Dùng một stack phát triển riêng, không liên kết với dữ liệu thật.

```sh
npm ci --ignore-scripts
supabase start -x realtime,imgproxy,postgres-meta,studio,edge-runtime,logflare,vector,supavisor
supabase db push --dry-run --skip-vault
supabase db push --skip-vault --yes
npm run local:env
npm run dev:server
```

Ở terminal khác, chạy `npm run dev` rồi truy cập [localhost:5173](http://localhost:5173). Giữ nguyên hostname khi mở email xác minh. Thư local nằm trong [Mailpit](http://127.0.0.1:54324). Phiên PKCE cần được mở trong trình duyệt đã khởi tạo yêu cầu. Dùng hai hồ sơ trình duyệt riêng để thử hai tài khoản. Tắt dịch vụ local bằng Ctrl+C khi cần. Giữ lại volume và tránh các lệnh reset database.

`npm run local:env` lấy cấu hình từ CLI local và ghi hai tệp bị Git bỏ qua. Chạy lại khi khóa phát triển thay đổi. Console của Supabase CLI có thể in khóa local, không đăng log này. Mặc định API tại `http://localhost:2567/api/v1`, WebSocket tại `ws://localhost:2567`, kiểm tra `/health` và `/ready` cùng cổng. Khi đổi cổng hãy thay đồng bộ `PORT` ở server cùng hai URL client.

## Chơi và chuyển dữ liệu

- Với lần vào đầu tiên, chọn **Gửi save để xác minh** nếu thấy bản v23. Khi đổi domain, hãy nhập tệp JSON theo [hướng dẫn chuyển save](docs/migration.md). Nếu chọn **Xác nhận chơi mới**, tài khoản nhận Garage mới với $1,500 và không thể nhập đè sau đó.
- Dùng WASD để di chuyển, Shift để chạy và Space để nhảy. Nhấp cảnh để khóa chuột nếu trình duyệt yêu cầu. Đến gần cửa và nhấn E hoặc chọn **Garage của tôi**. Tab mở danh sách phòng, hồ sơ, cộng đồng, lịch sử giao dịch và đăng xuất. Enter mở trò chuyện khi đang đi lại.
- Khi đi lại, cuộn xuống để nhìn nhân vật từ phía sau. Cuộn tiếp để lùi xa hơn, cuộn lên để trở về góc nhìn thứ nhất. Camera tự thu gần khi sát tường. Lúc lắp máy, cầm PC hoặc cắm dây, game tạm chuyển sang góc thao tác rồi trả lại góc nhìn đã chọn.
- Trong Garage, nhấn B mua hàng, I mở kho, O xem đơn, M quản lý PC, H xem hạ tầng. E tương tác với đồ vật, R xoay, V mở dây và nguồn trong PC Builder, Q rời bàn. Esc tạm dừng tại Garage của mình.
- Giá, danh mục, công thức thu nhập và giới hạn tích lũy v23 nằm trong các module gameplay dùng chung. Tài liệu điều khiển và lịch sử cũ được lưu [ở đây](docs/legacy-v23.md). Các lệnh chạy bản offline trong tài liệu lịch sử đã hết hiệu lực.

## Kiểm tra

```sh
npm run lint
npm run typecheck
npm run test:unit
npm run build
npm run build:server
```

Để chạy toàn bộ luồng kiểm thử local, dùng một stack chuyên kiểm thử. Cài Chromium và GnuPG, đặt `CHROMIUM` về tệp thực thi. Tắt hai tiến trình dev ở cổng 2567 và 5173 trước khi chạy `bash scripts/ci-test.sh`. Script tự mở hai bản build, kiểm tra API, socket, bảo mật, khôi phục và thao tác trên Chromium rồi đóng hai tiến trình do nó tạo. `npm run test:browser` chạy các bài trình duyệt lịch sử trong bản test riêng. Xem [phạm vi và kết quả](docs/testing.md) trước khi thử tải.

## Gói bàn giao

Trong thư mục chứa ZIP, chạy `sha256sum -c build-an-ai-v25.zip.sha256` với tệp checksum kèm theo rồi giải nén vào thư mục mới. Gói có cả mã nguồn, test, hướng dẫn và hai bản build cho development. Tạo lại cấu hình Supabase local theo phần đầu trước khi build. Khóa bí mật, bản lưu tài khoản, cơ sở dữ liệu và thư mục dependency được loại khỏi gói. Bản frontend cần khóa publishable và API khớp với stack đang dùng.

Khi cần đóng lại gói local, build cả hai phía, rồi chạy `python3 scripts/package.py ../build-an-ai-v25.zip` với tên đầu ra chưa có. Script dùng thư viện chuẩn Python 3.10 trở lên, kiểm các liên kết tài liệu, kiểm nội dung nhạy cảm, ghi thông tin giấy phép dependency và tạo SHA-256. Gói ZIP này phục vụ chuyển mã nguồn. Chỉ đưa thư mục `dist` đã build cho đúng môi trường lên Pages.

## Triển khai

| Môi trường | Frontend | Backend | Dữ liệu |
| --- | --- | --- | --- |
| Development | Vite 5173 | Node 2567 | Supabase local |
| Staging | `staging.<DOMAIN>`, nhánh `develop` | `api-staging.<DOMAIN>`, Railway | Supabase staging riêng |
| Production | `game.<DOMAIN>`, nhánh `main` | `api.<DOMAIN>`, Railway | Supabase production riêng |

Thay ký hiệu `<DOMAIN>` bằng tên miền đã được xác nhận khi cấu hình dashboard. Tạo hai dự án Supabase, hai dự án Pages Direct Upload và hai môi trường Railway riêng. Mỗi môi trường chạy một process Node ở Singapore. Chỉ cho phép bốn biến public trong [.env.example](.env.example). Đặt khóa bí mật và tài khoản database giới hạn quyền theo [server/.env.example](server/.env.example) tại Railway. Biến triển khai, khóa backup và tài khoản kiểm tra nằm trong GitHub Environments được bảo vệ.

Sau khi cấu hình theo [sổ tay triển khai](docs/deployment.md), thay đổi trên `develop` chạy kiểm thử, sao lưu, migration, staging và xác minh qua WebSocket. Production chỉ dùng **Release → Run workflow** từ `main`, cần đúng SHA và người duyệt môi trường. `dist/` là đầu ra của Pages, `server-dist/index.mjs` là bundle Node còn cần các dependency production. Bản build trong gói bàn giao dùng cấu hình phát triển. Phải build lại theo từng môi trường.

| Tài liệu | Dùng khi |
| --- | --- |
| [Kiến trúc và bảo mật](docs/architecture.md) | Mở rộng gameplay, quyền và giao dịch |
| [Nhập save](docs/migration.md) | Xác minh, phê duyệt hoặc từ chối bản v23 |
| [Triển khai](docs/deployment.md) | Domain, TLS, secrets, quy trình GitHub Actions và rollback |
| [Vận hành](docs/recovery.md) | Chỉ số, cảnh báo, backup và phục hồi |
| [Kiểm thử](docs/testing.md) | Kết quả đã đo, cách tái hiện và giới hạn |

Không có khóa sản xuất trong mã nguồn. Việc xác minh local không chứng minh đã có deployment công khai.
