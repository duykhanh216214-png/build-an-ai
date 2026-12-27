# Triển khai Build an AI Online

## Điều kiện mở dịch vụ

Bản nguồn dùng Cloudflare **Pages Direct Upload**, Railway **Dockerfile**, Supabase **PostgreSQL 17 + Auth + Storage** và GitHub Actions. Không dùng đồng thời tự deploy qua Git của nhà cung cấp và quy trình Release. Chọn hai bộ tài nguyên độc lập. Không gắn ứng dụng vào Supabase của dự án khác. Xác nhận chi phí, vùng và chính sách dữ liệu trước khi tiếp nhận người chơi thật.

Giữ nguyên ký hiệu `<DOMAIN>` trong tài liệu cho đến khi có domain thật. Thay toàn bộ dấu ngoặc trong giá trị nhập ở dashboard. Ghi lại mã dự án, domain và người chịu trách nhiệm từng môi trường trong sổ vận hành riêng.

| Biến | Staging | Production |
| --- | --- | --- |
| `APP_ENV` | `staging` | `production` |
| `CLIENT_URL` | `https://staging.<DOMAIN>` | `https://game.<DOMAIN>` |
| `VITE_API_URL` | `https://api-staging.<DOMAIN>/api/v1` | `https://api.<DOMAIN>/api/v1` |
| `VITE_WORLD_WS_URL` | `wss://api-staging.<DOMAIN>` | `wss://api.<DOMAIN>` |
| Nhánh mặc định của Pages | `develop` | `main` |
| Kích hoạt | Sau merge vào develop | Chọn SHA trên main và duyệt thủ công |

URL origin phải đúng giao thức, host và cổng, không thêm dấu `/` cuối. REST và WebSocket đi vào cùng một dịch vụ và cùng cổng. Không đặt đường dẫn `/api/v1` trên URL socket.

### Staging với địa chỉ miễn phí

Có thể dùng chính tên miền do nhà cung cấp cấp. Xác nhận chúng trong hai dashboard trước khi phát hành. Đặt `CF_PAGES_PROJECT` cả trên Railway và trong bước build, `CLIENT_URL=https://<CF_PAGES_PROJECT>.pages.dev`, `CLIENT_ORIGINS` trùng chính xác địa chỉ này. Đặt `STAGING_API_HOST` bằng hostname Railway của dịch vụ, không có giao thức, sau đó dùng `https://<STAGING_API_HOST>/api/v1` và `wss://<STAGING_API_HOST>`. Bước kiểm tra so khớp chính xác tên đã chọn. Chỉ thêm địa chỉ review cụ thể vào danh sách origin khi thật sự dùng preview. Cấu hình Auth và SMTP vẫn cần thiết.

Staging dùng một tiến trình và cho phép ngủ khi rảnh. Nếu kết nối thẳng đến PostgreSQL qua IPv6, bật IPv6 egress và kiểm tra chứng chỉ của máy chủ. Một số tài khoản Trial có hạn chế kết nối. Hãy kiểm tra lại hạn mức trước khi phát hành. Không gắn tự động vào nhánh nếu đang phát hành trực tiếp theo commit.

Có thể giới hạn quyền Storage của server staging bằng cách triển khai `supabase/functions/garage-archive/index.ts` trong đúng project. Tạo chuỗi ngẫu nhiên 48 byte ở dạng base64url và lưu riêng trong `ARCHIVE_TOKEN` trên Railway. Thay `ARCHIVE_TOKEN_SHA256` trong bản triển khai của hàm bằng SHA-256 dạng hex chữ thường của chuỗi này. Không ghi chuỗi gốc vào mã, log hoặc trình duyệt. Hàm xác minh khóa máy chủ riêng trước mọi yêu cầu, nên chỉ hàm này dùng `verify_jwt=false`. Kiểm tra cả yêu cầu hợp lệ lẫn trường hợp bị từ chối. Bucket phải tồn tại trước với thiết lập như bên dưới. Chọn đúng một trong hai biến `ARCHIVE_TOKEN` và `SUPABASE_SECRET_KEY` cho game server staging. Khóa quản trị của các bước sao lưu trong CI vẫn phải lưu riêng. Production giữ nguyên quy trình phê duyệt và khóa tách biệt.

## 1. Supabase

1. Tạo hai project, ưu tiên cùng vùng Singapore với Railway. Bật xác nhận email, tắt anonymous sign-in, đặt mật khẩu tối thiểu 10 ký tự. Cấu hình SMTP thật, quota phù hợp và kiểm tra gửi cả thư đăng ký lẫn thư reset. Mailpit chỉ dùng local.
2. Auth → URL Configuration. Site URL bằng `CLIENT_URL`. Thêm chính xác `<CLIENT_URL>/auth` và `<CLIENT_URL>/recover` vào danh sách redirect. Chỉ thêm hostname review cụ thể vào **staging**. Dùng email template với `{{ .ConfirmationURL }}` để giữ mã PKCE. Không dùng wildcard cho miền công khai.
3. Lấy API URL và cặp publishable/secret mới ở Project Settings → API Keys. Không dùng API key kiểu service role trong Vite. Giữ schema `game` ngoài danh sách Data API exposed schemas. Cơ sở dữ liệu mặc định đóng quyền đối với `anon` và `authenticated`.
4. Chạy [runtime-role.sql](../scripts/runtime-role.sql) **một lần** trong SQL Editor của đúng dự án trước release đầu tiên. Script tạo nhóm không đăng nhập `world_server` và tài khoản `garage_login` có NOINHERIT. Script kiểm tra và dừng nếu tài khoản sẵn có mang quyền bất thường. Qua kết nối psql riêng của quản trị viên dùng `\password garage_login`. Không đặt mật khẩu trong file SQL, lệnh shell, log CI hoặc chat.
5. Dùng direct connection hoặc **session pooler** cổng 5432 theo Connect. Direct dùng login `garage_login` và host `db.<PROJECT_REF>.supabase.co`. Session pooler dùng `garage_login.<PROJECT_REF>` và host `*.pooler.supabase.com` do Supabase cấp. Tên database là `postgres`. Mã hóa phần mật khẩu trong URL theo percent encoding. Không dùng transaction pooler cổng 6543, URI có query string hoặc tắt kiểm tra TLS. Lấy root CA tin cậy cho máy chủ đã chọn, lưu PEM dạng base64 một dòng. Nếu dùng pooler, chọn chuỗi CA thực sự xác minh được hostname pooler.
6. Dùng Auth → Users tạo một tài khoản kiểm tra đã xác minh, mật khẩu ngẫu nhiên dài và khác biệt ở mỗi môi trường. Không cấp quyền quản trị. Lần phát hành đầu, probe có thể khởi tạo hồ sơ riêng tư tên `QA_` kèm 3–18 ký tự chữ, số hoặc gạch dưới, cùng Garage mặc định duy nhất cho tài khoản trống. Probe thường chỉ đọc và vào phòng. Không dùng danh tính của người chơi.
7. Tạo bucket **private** `garage-imports`, giới hạn JSON 4 MiB. Server tạo nếu chưa có và từ chối bucket public. Không tạo policy upload từ trình duyệt. Bật backup tự động database và cấu hình kho mã hóa riêng theo [hướng dẫn phục hồi](recovery.md).

Migration trong `supabase/migrations` do workflow áp dụng. Với cấu hình local, `supabase start` khởi tạo stack và áp dụng migration. Các lệnh CLI 3.8.0 mặc định thao tác trên local. Lệnh remote phải ghi rõ `--remote="$SUPABASE_PROJECT_REF"`. Luôn đọc danh sách migration và chạy dry run trước khi ghi. Tránh `db reset`, thay đổi file đã áp dụng hoặc `migration repair` tự động.

### Khi staging đã có bảng game

Nếu Supabase cấp số phiên bản mới cho lần khởi tạo gộp role và schema, bước `staging-baseline.mjs` so SHA-256 của bản ghi `online_world` với đúng nội dung hai tệp SQL đã kiểm thử. Chỉ khi trùng khớp, bước này dùng số phiên bản trên Supabase trong bản sao tạm của GitHub Actions. Môi trường mới vẫn dùng migration gốc. Bước này chỉ đọc lịch sử, không sửa dữ liệu hoặc migration trên database. Khi có sai khác, dừng và kiểm tra trước khi phát hành. Không chạy lệnh push thủ công từ thư mục local vào database được khởi tạo theo cách này.

## 2. Railway và DNS

- Tạo dịch vụ trống riêng cho từng môi trường. Root là thư mục chứa `Dockerfile`, `railway.toml` và `package.json`. Tắt tự deploy từ Git. Chọn Singapore `asia-southeast1-eqsg3a`, 1 replica. Cấu hình đặt `overlapSeconds=0`, drain 35 giây, không ngủ, restart khi lỗi tối đa 8 lần. Không nhân đôi process bằng PM2 hoặc Redis.
- Cấu hình Variables theo [mẫu server](../server/.env.example). Cả hai môi trường dùng `NODE_ENV=production`. Đặt `APP_ENV` theo bảng. Để Railway cấp `PORT`. `CLIENT_ORIGINS` là origin chính xác của client, nếu có preview staging hãy nối bằng dấu phẩy. Chỉ nhận origin production dạng `https://game.<DOMAIN>`. `WORLD_CAPACITY=8`, giới hạn 4–8. `GARAGE_CAPACITY=6`, giới hạn 2–16 tính cả chủ. `DB_POOL_SIZE=12` là điểm khởi đầu, giới hạn theo quota thật. `LOG_LEVEL=info` giữ được cửa sổ số liệu 30 giây.
- Đặt `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `DATABASE_URL` và `DB_CA_BASE64` tại Railway. Chỉ runtime có khóa Storage và tài khoản `garage_login`. Không nhập DATABASE_ADMIN_URL tại Railway.
- Mở Networking → Custom Domain. Thêm hostname API tương ứng và trỏ vào cổng HTTP mà ứng dụng lắng nghe. Thêm chính xác các bản ghi CNAME/TXT Railway cấp trong DNS. Dùng DNS only để client kết nối trực tiếp đến TLS của Railway và tránh thêm proxy không cần thiết. Chờ xác minh certificate. Giữ đường dẫn `/<processId>/<roomId>` và query đặt chỗ WebSocket nguyên vẹn. Tránh cache và ghi log query chứa vé. Proxy tùy chỉnh cần chuyển Upgrade và cấu hình lại trust proxy theo số hop thật.
- Build Node 24, start `node server-dist/index.mjs`, lắng nghe `0.0.0.0:$PORT`. Docker chạy dưới user node. `GET /health` trả liveness, revision, môi trường và URL Auth công khai. `GET /ready` trả 200 sau khởi tạo và truy vấn DB thành công, 503 khi dịch vụ chưa sẵn sàng. Railway dùng `/ready` trong 120 giây.

## 3. Cloudflare Pages

Tạo hai Pages project **Direct Upload** riêng. Đặt nhánh mặc định đúng bảng. Có thể tạo bằng Wrangler từ terminal đã đăng nhập với `wrangler pages project create <PAGES_PROJECT> --production-branch <BRANCH>`. Build trong Actions bằng `npm run build`, đầu ra `dist`, base `/`. Không cần chạy Node trên Pages. Thay VITE ở dashboard sau Direct Upload không sửa được bundle đã build, phải phát hành lại từ GitHub.

Trong Custom Domains của đúng Pages project, gắn hostname web, hoàn thành DNS theo dashboard rồi kiểm tra HTTPS. Không tự trỏ hostname sang dự án khác. Header CSP do Vite sinh chỉ mở API, WSS và Supabase của môi trường đó. Chỉ cache dài hạn `/bundle/*` đã băm tên. Không cache `revision.txt` và HTML lâu.

Để Pages phục vụ trực tiếp ứng dụng tại `/auth`, `/recover` và `/login`, giữ đường dẫn tài nguyên tuyệt đối và dùng cơ chế SPA mặc định của Pages. Không thêm `404.html` ở thư mục gốc, Access hoặc quy tắc chuyển các đường dẫn này sang `/index.html`. Pages có thể trả 308 về `/` và làm mất ngữ cảnh khôi phục mật khẩu. Kiểm tra cả ba đường dẫn trả 200 trực tiếp với `node scripts/probe.mjs --web-only` sau khi phát hành.

**Preview** dùng workflow riêng chạy thủ công trên develop. Tạo GitHub Environment `preview` chỉ có bốn biến VITE của staging, `SUPABASE_PROJECT_REF` staging, `CF_PAGES_PROJECT` staging, `CLOUDFLARE_ACCOUNT_ID`, `CLIENT_URL=https://review.<STAGING_PAGES_PROJECT>.pages.dev` và token Pages phạm vi staging. Cấp quyền URL review đó trong CORS và Auth staging. Không cho PR từ fork nhận secrets. Nếu cần cô lập cả dữ liệu preview, dùng một stack staging phụ và đổi đồng bộ các biến.

## 4. GitHub Environments

Tạo repository riêng từ thư mục đã làm sạch. Bật Actions với quyền `contents: read`. Tạo nhánh `main`, `develop` và bật branch protection, bắt buộc Verify. Tạo Environment `staging` chỉ cho phép develop, `production` chỉ cho phép main. Cấu hình **Required reviewers** cho production, cấm tự duyệt và bypass nếu gói hỗ trợ. Khi gói không hỗ trợ người duyệt, giữ khóa production ngoài repo đến lúc người phụ trách phê duyệt. Không mở quyền production cho workflow trên nhánh khác.

| Nơi đặt | Tên | Nguồn |
| --- | --- | --- |
| Variables | `CLIENT_URL`, `VITE_API_URL`, `VITE_WORLD_WS_URL` | Bảng trên |
| Variables | `SUPABASE_PROJECT_REF`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | Ref và public key của đúng project |
| Variables | `RAILWAY_PROJECT_ID`, `RAILWAY_ENVIRONMENT_ID`, `RAILWAY_SERVICE_ID` | Railway dashboard |
| Variables | `CF_PAGES_PROJECT`, `CLOUDFLARE_ACCOUNT_ID` | Tên Pages và account ID |
| Variables | `SMOKE_USERNAME` | Tên dành riêng, bắt đầu bằng QA_ |
| Variables | `R2_BUCKET`, `BACKUP_RECIPIENT`, `BACKUP_PUBLIC_KEY_BASE64` | Bucket private và khóa **công khai** GPG riêng |
| Secrets | `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD` | Token CLI giới hạn phạm vi và mật khẩu project cho migration |
| Secrets | `SUPABASE_SECRET_KEY`, `DATABASE_ADMIN_URL`, `DB_CA_BASE64` | Storage và kết nối backup có quyền dump. Chọn session pooler nếu runner chỉ hỗ trợ IPv4 |
| Secrets | `RAILWAY_TOKEN` | Project token đúng môi trường |
| Secrets | `CLOUDFLARE_API_TOKEN` | Token có Pages Edit cho account đích |
| Secrets | `SMOKE_EMAIL`, `SMOKE_PASSWORD` | Tài khoản kiểm tra riêng |
| Secrets | `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | Quyền đọc và ghi duy nhất bucket backup của môi trường |

Cấm dùng chung thông tin đăng nhập giữa các environment. Không đặt secrets ở repository variables. Không dùng khóa GPG riêng trên runner. Trước khi cấp quyền, xác nhận ID ở cả ba dashboard, giới hạn token và sao lưu khóa khôi phục. `scripts/gate.mjs` kiểm tra cấu hình public, nhánh và định dạng trước migration. Việc xác minh sở hữu ID thực tế phụ thuộc quyền của token tại nhà cung cấp.

## 5. Thứ tự phát hành và quay lui

1. PR chạy lint, cả hai typecheck, test luật v23, mô phỏng game, audit dependency, khởi tạo DB sạch, kiểm tra migration, hai bản build, Docker, bảo mật, phục hồi, browser và multiplayer. Không dùng khóa cloud.
2. Sau merge develop, Release thực thi lại Verify. Build với SHA, duyệt kế hoạch migration, dump nhất quán và xác minh bản mã hóa tải về từ R2, sau đó mới áp dụng migration. Chỉ bỏ qua dump khi đã kiểm tra schema game hoàn toàn chưa tồn tại ở lần cài đầu.
3. Railway phải trả về đúng SHA và Supabase URL trước khi upload Pages. Sau đó kiểm tra HTML, bundle, CSP, SPA, Auth, đặt chỗ, danh sách người chơi và một frame thật qua socket. Staging còn tạo tài khoản tạm kiểm tra mua hàng, multiplayer, bảo mật và gửi save cũ, sau đó dọn đúng các tài khoản do test tạo.
4. Đối chiếu log, chạy thử với hai máy, kiểm tra email thật và kết quả test tải staging riêng. Ghi lại ID deployment tốt hiện tại của Railway và Pages, SHA, version migration và điểm khôi phục. Khi thay đổi schema, dùng chiến lược mở rộng trước, chuyển code sau, chỉ loại bỏ trường cũ ở release riêng sau thời gian tương thích.
5. Merge main không tự phát hành. Chọn **Release → Run workflow → main**, nhập đúng SHA 40 ký tự đã kiểm tra, chờ người duyệt. Xem kết quả từng job. Job bị skip, pending hoặc chỉ qua health không đồng nghĩa hoàn tất. Probe production không chạy test mua hàng hay load.
6. Nếu bản mới có lỗi, khóa phát hành tiếp. Dùng Railway Rollback/Redeploy deployment tốt và Pages → Deployments → Rollback bản tương thích. Xác minh lại với `GITHUB_SHA=<SHA_CŨ> node scripts/probe.mjs` ở shell có biến công khai và tài khoản kiểm tra. Nếu rollback nền tảng không còn khả dụng, phát hành commit sửa tương thích qua quy trình duyệt. Không tự xóa, restore hoặc rollback dữ liệu thật. Xem [xử lý sự cố](recovery.md).

## Tài liệu nền tảng

[Supabase CLI](https://supabase.com/docs/reference/cli/introduction) · [Auth redirects](https://supabase.com/docs/guides/auth/redirect-urls) · [Kết nối PostgreSQL](https://supabase.com/docs/guides/database/connecting-to-postgres) · [Railway regions](https://docs.railway.com/deployments/regions) · [Railway networking](https://docs.railway.com/networking/public-networking) · [Pages Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/) · [Pages domains](https://developers.cloudflare.com/pages/configuration/custom-domains/) · [GitHub environments](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments)
