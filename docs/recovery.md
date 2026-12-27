# Vận hành, sao lưu và phục hồi

## Theo dõi hoạt động

Dùng `LOG_LEVEL=info` để thu đủ số liệu. Railway nhận JSON từ stdout. Không log header, URL chứa vé, chuỗi kết nối, nội dung chat, token, mật khẩu hoặc snapshot. Chỉ bật chuyển log tới kênh có kiểm soát truy cập và chính sách lưu giữ. Tài khoản kiểm thử cần được tách khỏi người chơi thực.

| Tín hiệu | Nơi xem | Việc cần làm |
| --- | --- | --- |
| `/health` | Liveness, release, môi trường và project Auth công khai | Đối chiếu với SHA của `/revision.txt` và project được duyệt |
| `/ready` | Trả 200 khi sẵn sàng và DB trả lời. Lỗi trả 503 | Ngừng chuyển traffic mới khi lỗi. Kiểm tra DB, TLS, quyền và migration |
| `window` mỗi 30 giây | `players`, `world`, `garages`, `capacity`, `seats`, `joins`, `disconnects` | Kiểm tra tỷ lệ rời bất thường so với số người, số ghế chờ và nhịp kết nối lại |
| Độ trễ | `httpP95`, `rttMean`, `eventLoopP95` tính bằng ms | Tách chậm mạng, chờ DB và nghẽn CPU. Cảnh báo sẵn có khi event loop vượt 150 ms |
| Máy chủ | `cpuPercent`, `rssMB`, `dbOpen`, `dbIdle`, `dbWaiting` | Đối chiếu quota Railway và kết nối Supabase. 100% CPU tương đương một lõi |
| Lỗi | `queryFailures`, `saveFailures`, `transactionFailures`, `authFailures`, `clientErrors`, `serverErrors`, `roomFailures` | Đối chiếu lỗi server, mã frontend, từ chối nghiệp vụ và lịch phát hành |
| Vòng đời | `ready`, `draining`, `shutdown`, `crash`, `startup_failed` | Điều tra restart, OOM và deploy không thành công |

Thiết lập cảnh báo tại nhà cung cấp trước khi nhận người chơi thật. Điểm khởi đầu đề xuất là báo ngay khi crash, lỗi ghi hoặc lỗi backup. Báo khi readiness lỗi liên tiếp, pool còn người chờ liên tục, bộ nhớ vượt 80% quota hoặc độ trễ tăng nhiều cửa sổ. Đặt ngưỡng cuối dựa trên số đo staging. Lần kiểm tra định kỳ đầy đủ dùng `npm run probe` với các biến ở [sổ tay triển khai](deployment.md) và tài khoản QA riêng. Probe kiểm tra cả đăng nhập, build, các đường dẫn SPA và phòng WebSocket. Readiness riêng lẻ không chứng minh luồng đăng nhập hoạt động.

Theo dõi dung lượng `player_saves`, `transactions`, `messages`, `audit`, WAL và thời gian autovacuum. Một người chơi liên tục trong Garage có thể sinh khoảng 3.600 biên nhận nhịp nền mỗi giờ. Kiểm tra dự báo tăng trưởng ở staging. Không xóa khóa chống ghi trùng hoặc lịch sử tài sản tùy tiện. Khi lưu trữ lạnh phải giữ chỉ mục chống phát lại và đối chiếu số dư trước khi đổi cách ghi. Xử lý `reports` trong kênh quản trị được phân quyền. Ghi lại quyết định xử lý và chính sách lưu tin nhắn.

## Hai lớp sao lưu

1. **Supabase**. Chọn gói có sao lưu tự động, kiểm tra Dashboard → Database → Backups, thời điểm, thời gian lưu và khả năng phục hồi riêng. Bật PITR nếu mục tiêu mất dữ liệu tối đa ngắn hơn chu kỳ backup. Kiểm tra Auth, role, cấu hình SMTP và redirect trong diễn tập. Backup của PostgreSQL không chứa nội dung tệp Storage.
2. **Bản sao tách biệt**. `scripts/backup.mjs` lấy snapshot PostgreSQL ở mức repeatable read, chạy `pg_dump` schema `game` theo cùng snapshot và lập manifest số hàng cùng tham chiếu `migration_records`. Tải các JSON đã tham chiếu ở bucket riêng, kiểm SHA-256 và mã hóa toàn bộ archive bằng GPG. `scripts/backup-offsite.sh` gửi archive và checksum sang R2 rồi đọc lại toàn bộ để đối chiếu. Các tệp mới ở bucket khác hoặc chưa được tham chiếu cần chính sách riêng. Bản sao này không chứa thông tin xác thực của Supabase Auth.

Tạo cặp khóa GPG trên máy khôi phục được bảo vệ. Giữ khóa bí mật và bản dự phòng ngoại tuyến, kiểm tra giải mã trước khi nhận người chơi. Đưa duy nhất khóa công khai và fingerprint đầy đủ 40 hoặc 64 ký tự hex lên GitHub Environment. Dùng bucket riêng tư theo môi trường, khóa truy cập giới hạn bucket và chính sách giữ bản bất biến. Lưu checksum của lần chạy ở nơi có kiểm soát độc lập. Không tin tệp tải từ nguồn không xác định.

Release chạy bản sao ngoài trước khi áp dụng migration. Ngoài các lần phát hành, chạy workflow **Offsite snapshot** trên đúng nhánh và môi trường. Đặt lịch riêng ở hệ thống vận hành của chủ dự án theo mục tiêu phục hồi, ví dụ mỗi ngày và trước thay đổi lớn. Theo dõi thời điểm thành công gần nhất và diễn tập sau thay đổi schema. Workflow thủ công đã có trong mã nguồn. Chưa kích hoạt lịch, tài khoản R2 hoặc backup của dự án hosted.

### Thử trên development cô lập

Cài GnuPG, Docker, Node 24, tar và chạy stack theo [README](../README.md). Dùng dữ liệu thử, không trỏ đến staging hoặc production.

```sh
npm run test:backup
```

Bài thử tạo khóa tạm, xuất schema, mã hóa và giải mã, phục hồi vào database tạm, kiểm tra số hàng, RLS, đơn hàng, tiền và biên nhận. Nó xóa rồi khôi phục riêng đối tượng do bài thử tạo trong Storage, kiểm tra tải lại không ghi trùng và chứng minh tệp hỏng bị từ chối. Database tạm chỉ dựng những cột Auth cần để kiểm khóa ngoại. Đây chưa phải diễn tập PITR của dịch vụ Supabase hosted.

Muốn giữ một bản local riêng, nạp khóa công khai GPG đã xác minh vào keyring và đặt `BACKUP_RECIPIENT` trước khi chạy:

```sh
umask 077
export DEV_DATABASE_CONTAINER=supabase_db_build-an-ai
export BACKUP_DIR="$HOME/garage-private-backups"
node --env-file=server/.env.local scripts/backup.mjs
```

### Phục hồi trong đích cô lập

1. Ghi lại môi trường, SHA, thời điểm hỏng và thời điểm mong muốn. Dừng nhận thao tác ghi vào hệ gặp sự cố. Giữ nguyên nguồn cũ và bản sao hiện có. Chuẩn bị dự án phục hồi tách biệt, tắt email thật, chặn người chơi và thay secrets.
2. Khôi phục đầy đủ database từ backup nhà cung cấp hoặc PITR theo gói nếu có, bao gồm các UUID Auth. Ưu tiên phương án này. Xác nhận schema, role, lịch sử migration, khóa ngoại, bucket và thời điểm. Chọn archive Storage cùng dự án chứa đủ tham chiếu tại thời điểm phục hồi.
3. Tải cặp tệp đã xác minh nguồn gốc vào máy cô lập, đối chiếu checksum độc lập. Làm việc trong thư mục chỉ chủ đọc được, chuyển `ARCHIVE` thành tên tệp `.tar.gpg` tại đó và `PROJECT_DIR` thành thư mục mã nguồn.

```sh
umask 077
sha256sum -c "$ARCHIVE.sha256"
work=$(mktemp -d)
gpg --output "$work/snapshot.tar" --decrypt "$ARCHIVE"
tar -tf "$work/snapshot.tar"
mkdir "$work/data"
tar --no-same-owner -xf "$work/snapshot.tar" -C "$work/data"
node "$PROJECT_DIR/scripts/restore-files.mjs" "$work/data" --verify
```

4. Nếu database đã phục hồi schema game, bỏ qua lệnh dưới. Chỉ dùng dump logic cho đích phục hồi **chưa có schema game** nhưng đã có UUID Auth gốc, role `world_server` không đăng nhập và các role chuẩn của Supabase. Kiểm đích bằng `psql` và cấu hình dịch vụ PostgreSQL `garage_recovery` riêng với TLS, không đặt mật khẩu trên dòng lệnh. Dùng client PostgreSQL 17 phù hợp phiên bản đích.

```sh
psql 'service=garage_recovery' -c "select current_database(), current_user, to_regnamespace('game')"
pg_restore --list "$work/data/game.dump"
pg_restore --exit-on-error --single-transaction --no-owner --dbname='service=garage_recovery' "$work/data/game.dump"
```

5. Đặt biến vận hành đến **đích** với `CONFIRM_PROJECT`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `DATABASE_ADMIN_URL`, `DB_CA_BASE64` và `APP_ENV`. Đặt `RESTORE_SOURCE` theo project gốc ghi trong manifest. Tạo bucket `garage-imports` riêng tư. Đối chiếu tệp trước, chỉ tải lên những đối tượng còn thiếu khi đích và thời điểm đã được kiểm tra.

```sh
node "$PROJECT_DIR/scripts/restore-files.mjs" "$work/data" --check-target
# Mã 2 cho biết có tệp thiếu. Mọi lỗi khác phải được điều tra trước.
CONFIRM_UPLOAD=missing-only node "$PROJECT_DIR/scripts/restore-files.mjs" "$work/data" --restore-missing
node "$PROJECT_DIR/scripts/restore-files.mjs" "$work/data" --check-target
```

6. Script chỉ dùng tham chiếu còn trong DB đích, dừng nếu digest không khớp và không ghi đè đối tượng. So số hàng với manifest khi dùng cùng snapshot, đối chiếu số dư với giao dịch cuối, kiểm tra RLS, UUID, quyền Storage và vai trò runtime. Dùng phiên bản server tương ứng rồi kiểm tra xác thực, World, Garage, giao dịch lặp và save trên tài khoản QA. Ghi lại RPO và RTO thực đo. Chỉ chuyển traffic sau khi người phụ trách duyệt. Hủy dữ liệu giải mã tạm theo quy trình nội bộ.

## Sự cố theo tình huống

| Sự cố | Ứng phó và tiêu chí mở lại |
| --- | --- |
| Server crash hoặc hết bộ nhớ | Kiểm tra sự kiện Railway và log trước khi khởi động lại. Railway cấu hình tối đa 8 lần restart do lỗi. Chỉ nhận người khi `/ready` và probe đạt. SIGTERM từ chối phiên mới, đợi ghi HTTP, đóng phòng và pool. Mốc thoát 26 giây, thời gian drain Railway 35 giây |
| Database mất kết nối | Giữ server ngoài luồng nhận mới. Kiểm quota, TLS, pool, quyền và tình trạng Supabase. Không phát hành biên nhận thành công bằng RAM. Khi DB trở lại, kiểm tra readiness, save và giao dịch cuối |
| Phòng mất | Client xin vé mới, kiểm lại quyền, tải snapshot và roster hiện tại. Phòng chung mới có thể khác. Kiểm tra `roomFailures` và phòng khác vẫn chơi được |
| Người chơi rớt mạng | Khôi phục mạng và phiên, trở về điểm vào đã cấp quyền. Nếu lời mời hết hạn, về World. Không phát thưởng từ đồng hồ thiết bị |
| Giao dịch bị gián đoạn | Kiểm `owner`, `request_id`, `revision` và số dư đã commit. Retry cùng UUID và nội dung nếu cần. Nếu đã có biên nhận, đồng bộ bản hiện hành. Không tạo giao dịch bù tự động |
| Migration lỗi | Dừng pipeline, giữ app tương thích, so lịch sử migration và đối chiếu snapshot trước phát hành. Sửa bằng migration tiến trên staging, thử lại có duyệt. Không down migration hay xóa dữ liệu tự động |
| Bản mới lỗi | Quay lại cặp Railway và Pages tương thích theo [hướng dẫn](deployment.md), kiểm SHA, CORS, health, WebSocket và một lần đọc save. Không quay lùi dữ liệu người chơi cùng ứng dụng |

Tài liệu nhà cung cấp gồm [Supabase Backups](https://supabase.com/docs/guides/platform/backups) và [Cloudflare R2 Bucket locks](https://developers.cloudflare.com/r2/buckets/bucket-locks/).

