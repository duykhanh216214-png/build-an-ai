# Kiến trúc Online World

## Từ tài khoản đến phòng chơi

1. `src/Online/Root.tsx` kiểm tra kết nối và phiên Supabase. Luồng xác nhận email và đặt lại mật khẩu dùng PKCE. Tài khoản phải xác minh email, có username duy nhất và nhân vật trước khi tạo hoặc nhập Garage. Trang chưa đăng nhập không nạp cảnh chơi.
2. `server/auth.ts` gửi token đến Auth qua `getUser`, đối chiếu subject, role, session và thời hạn. Cache tối đa 4.096 mã băm token cho lần xác minh tiếp theo. Hàm `game.session_valid` đối chiếu Auth, khóa tài khoản và phiên trong database. Các API chơi còn kiểm tra người dùng đã có save.
3. `GameDataService` nhận snapshot từ `/me` và xin vé phòng qua `/join`. Client dùng vé Colyseus cho WebSocket cùng host API. Server kiểm soát số chỗ, kiểm tra Origin trình duyệt và không nhận ID người gửi do client tự gán. Đăng nhập vào phòng từ phiên khác sẽ thay kết nối đang chơi.
4. Khi mất kết nối, client rời cảnh, kiểm tra lại phiên và xin chỗ mới. Snapshot đã commit là điểm khôi phục. Phòng tạm và tọa độ đứng có thể thay đổi. Token hết hạn, tài khoản bị khóa, đổi quyền Garage hoặc mất nguồn xác thực sẽ làm phiên tương ứng bị từ chối hoặc ngắt. Server kiểm lại thành viên mỗi 10 giây.

## Một máy chủ, hai loại phòng

| Loại phòng | Nguồn dữ liệu | Quy tắc |
| --- | --- | --- |
| World | `src/Online/space.ts` và `plaza.ts` | Matchmaking tự chọn phòng còn chỗ. `WORLD_CAPACITY` từ 4 đến 8, mặc định 8 |
| Garage | Tài sản gắn với UUID chủ trong PostgreSQL | `GARAGE_CAPACITY` từ 2 đến 16, mặc định 6, dành một chỗ cho chủ. Khi phòng rỗng dữ liệu Garage vẫn tồn tại |

`src/Player/movement.ts` xử lý di chuyển dùng chung. Client dự đoán vị trí của mình và nội suy người khác. Server nhận phím, góc nhìn và số thứ tự, tự tính vận tốc, va chạm, chạy và nhảy. Bước thời gian bị giới hạn, sau 420 ms không có input thì xóa phím giữ. Phòng phát các gói pose nhị phân ở nhịp đích 20 Hz, tách khỏi roster, emote, chat và phần cứng. Các hoạt ảnh cùng ngoại hình lấy từ `src/Player/avatar.ts`. WebSocket giới hạn 2 KiB mỗi thông điệp đầu vào và tối đa 48 thông điệp mỗi giây cho mỗi client.

Khách đã đăng nhập chỉ thấy phần dữ liệu do `src/Online/public.ts` chọn để dựng hình, gồm PC, vị trí, dây đã cắm, trạng thái máy và tiến độ công khai. Không chuyển tiền, kho, nội dung ổ đĩa, thư, hợp đồng, trọng số hay dữ liệu huấn luyện cho khách. Khi gửi lệnh, server xác định Garage từ kết nối của chính người gửi, kiểm tra vai trò chủ, vị trí và điều kiện hành động. Chủ có thể đặt riêng tư, mời hoặc thu hồi quyền. Chặn người chơi cũng ảnh hưởng đến quyền thăm Garage.

## API và giới hạn

Mọi đường dẫn dưới đây dùng tiền tố `/api/v1`. Chỉ `/health` và `/ready` nằm ở gốc. Các API nghiệp vụ dùng bearer token. Payload JSON thông thường giới hạn 32 KiB. Lỗi được trả về bằng thông báo giới hạn, không gửi stack trace.

| Nhóm | Đường dẫn | Quy tắc |
| --- | --- | --- |
| Phiên | `/me`, `/renew`, `/logout` | Khôi phục dữ liệu của chính mình, làm mới danh tính phiên phòng và rời phiên |
| Hồ sơ | `/profile`, `/settings` | Kiểm tra tên, danh mục ngoại hình và cấu hình được phép |
| Khởi tạo | `/import`, `/bootstrap` | Bản cũ tối đa 4 MiB, chờ duyệt trước khi cấp tài sản. Xem [chuyển save](migration.md) |
| Chơi | `/join`, `/command`, `/history` | Tối đa 32 lệnh mỗi 10 giây. Lịch sử phân trang 40 giao dịch theo revision, lọc nhịp nền không đổi tiền |
| Cộng đồng | `/people`, `/social`, `/chat`, `/messages` | Kết bạn, tìm kiếm, báo cáo, chặn, lời mời, chat theo phòng và tin nhắn riêng. Tối đa 6 lần gửi chat mỗi 10 giây |
| Sự cố | `/client-error` | Chỉ nhận mã lỗi đã định nghĩa |

API có thêm giới hạn theo IP và danh tính. Production dùng tối đa 900 yêu cầu mỗi phút cho một IP và 230 mỗi phút cho một tài khoản. Giám sát tỷ lệ 429 ở trường học và mạng dùng chung. Không nới giới hạn bằng cách tin tùy ý vào header proxy. Kiểm tra chuỗi proxy trên Railway trước khi mở cổng công khai.

## Save và giao dịch

- `src/Online/protocol.ts` định nghĩa ý định thao tác. `server/validation.ts` giới hạn kiểu, độ dài và biến thể. Client không gửi số dư mới, thời gian đã chơi, kết quả mô phỏng hoặc snapshot để ghi đè.
- `GameDataService` xếp hàng lệnh theo thứ tự. Mỗi lệnh có UUID, revision đã đọc và hành động. `server/saves.ts` khóa hàng save của chủ, đối chiếu mã băm hành động và biên nhận, kiểm tra revision, chạy `server/simulation.ts` bằng đồng hồ server và các quy tắc gameplay dùng chung. Hai yêu cầu đến đồng thời còn được kiểm tra lại dưới khóa.
- PostgreSQL lưu snapshot, trạng thái bộ đếm, các hàng PC, kho, model và hợp đồng thay đổi, biên nhận giao dịch cùng audit trong một transaction. Cột số dư theo cent được đối chiếu với kết quả mô phỏng. Chỉ trả thành công khi `COMMIT` hoàn thành. Cùng mã và nội dung trả lại snapshot hiện hành. Dùng mã cũ cho nội dung khác bị từ chối. Khi có xung đột revision, tải lại và đánh giá trạng thái trước khi ra lệnh mới.
- Nhịp nền trong Garage của chủ có thể tạo một checkpoint mỗi giây. Mỗi nhịp có biên nhận, audit nghiệp vụ tách riêng các lệnh khác. Thời gian POST, đơn hàng và tác vụ tương tác phụ thuộc kết nối Garage, tối đa 1,5 giây mỗi bước. Thu nhập tích lũy của AI cá nhân tuân theo giới hạn 8 giờ của v23 khi server tính lại. Tạm dừng và menu gửi trạng thái cho server. Không nhận thời gian cộng tiền do client truyền.
- Lưu trình duyệt phục vụ phiên Supabase, tùy chọn cũ và chuyển dữ liệu. Tệp save v23 không được dùng để chạy gameplay online sau khởi tạo. Bản kiểm thử hồi quy v23 được build riêng, không nằm trong đầu ra Pages.

## Phạm vi dữ liệu và quyền

Schema `game` có 18 bảng. `auth.users` là định danh gốc. Không bật schema này trong Data API.

| Nhóm | Bảng |
| --- | --- |
| Nhân vật và thiết lập | `profiles`, `characters`, `player_settings` |
| Tài sản và quyền thăm | `garages`, `garage_members`, `player_saves`, `pcs`, `inventory`, `ai_models`, `contracts` |
| Giao dịch và nguồn gốc | `transactions`, `migration_records`, `audit` |
| Cộng đồng | `friendships`, `friend_requests`, `blocks`, `messages`, `reports` |

RLS bật trên mọi bảng. `anon`, `authenticated` và `public` không có quyền đọc hoặc ghi trực tiếp. Backend đăng nhập bằng `garage_login` không kế thừa quyền, dùng `SET LOCAL ROLE world_server` trong từng transaction. Policy backend có phạm vi nhiều chủ để làm matchmaking và xã hội. Ranh giới sở hữu đặt ở API và truy vấn, không dùng role này cho trình duyệt. Quyền ghi giới hạn theo bảng và cột. Trigger chặn server tự phê duyệt nhập save. Công cụ vận hành chạy ngoài ứng dụng. Bucket `garage-imports` luôn riêng tư.

## Khi mở rộng

Một process giữ presence, vé phòng, nhịp chuyển động và giới hạn tần suất. Chỉ bật một replica. Đo độ trễ, hàng đợi pool, WAL, dung lượng biên nhận theo ngày và mức dùng CPU theo [sổ tay vận hành](recovery.md). Trước khi thêm process phải chia sẻ Colyseus Presence và Driver, phân phối lời mời và sự kiện thu hồi, giới hạn tần suất toàn cụm và bảo đảm chỉ một phiên điều khiển mỗi tài khoản. Bản này không yêu cầu Redis.

