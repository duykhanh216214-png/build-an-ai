# Chuyển tiến trình v23 sang tài khoản

## Dành cho người chơi

**Giữ lại thiết bị, hồ sơ trình duyệt và bản lưu cũ** đến khi đã kiểm tra lại tiền, kho, các PC và tiến trình AI sau khi tải lại. Không xóa dữ liệu trang. Không gửi tệp cho người lạ. Không chia sẻ toàn bộ Local Storage, cookie hoặc mã phiên.

1. Đăng ký, xác minh email và tạo nhân vật. Nếu dùng đúng địa chỉ cũ, màn hình **Garage của bạn** sẽ tự tìm khóa `build-an-ai.garage.v2`.
2. Nếu đổi địa chỉ, xuất bản v23 từ địa chỉ cũ theo hướng dẫn bên dưới. Ở địa chỉ mới, bấm **Chọn tệp save v23** và chọn JSON UTF-8 tối đa 4 MiB.
3. Chọn **Gửi save để xác minh**. Tài khoản ở trạng thái **Đang xác minh**. Có thể đăng xuất trong khi chờ. Chọn **Kiểm tra lại** khi quản trị viên đã xử lý.
4. Sau khi duyệt, bấm **Nhập vào tài khoản**. Vào Garage kiểm tra tiến trình. Đăng xuất và đăng nhập lại để đối chiếu với bản lưu trên server.

**Tạo Garage mới → Xác nhận chơi mới** khởi tạo $1,500 và đóng quyền nhập trên tài khoản đó. Tạo màn mới sau này cũng không mở lại quyền nhập. Yêu cầu đang chờ duyệt chặn khởi tạo song song. Với yêu cầu bị từ chối, liên hệ vận hành để đối chiếu trước khi chọn chơi mới. Bản gốc trên trình duyệt vẫn được giữ.

### Xuất khi đổi địa chỉ

Trình duyệt phân vùng lưu trữ theo giao thức, hostname và cổng. Trang trên domain mới không đọc được dữ liệu từ domain cũ.

- Chủ trang cũ có thể đặt hai tệp [index.html](../tools/export-v23/index.html) và [export.js](../tools/export-v23/export.js) cạnh nhau trong `export-v23/` trên đúng origin cũ. Không thay thế trang chính. Mở thư mục này từ hồ sơ đã chơi, tải `build-an-ai-v23.json`. Công cụ chỉ đọc khóa trên và tạo tệp tại thiết bị. Mở công cụ bằng `file://` hoặc domain khác sẽ không thấy dữ liệu.
- Nếu chưa thể đặt công cụ ở địa chỉ cũ, mở game cũ trong trình duyệt đã chơi. Vào DevTools → Application → Local Storage → đúng địa chỉ, chọn riêng giá trị của `build-an-ai.garage.v2` và lưu nguyên văn vào một tệp văn bản UTF-8 đuôi `.json`. Không chạy mã do người khác gửi trong Console.

Công cụ xuất chỉ sao chép save gameplay. Tùy chọn âm thanh, chất lượng và hiển thị lưu ở các khóa riêng được chuyển khi trình duyệt đọc được trên cùng origin. Khi đổi origin, chỉnh lại các tùy chọn này trong game để lưu lên tài khoản.

## Dành cho quản trị viên

v23 lưu JSON trên máy người chơi và chưa ký số. Kiểm tra cấu trúc và SHA-256 chỉ giúp đối chiếu nội dung. Chúng không chứng minh ai là chủ cũ hoặc số tiền có nguồn gốc hợp lệ. Vì thế, hàng đợi duyệt tách khỏi tài khoản chơi và API server. Chỉ duyệt khi có bằng chứng độc lập phù hợp, ví dụ bản sao lưu do đơn vị vận hành nắm giữ. Khi không thể xác minh, giữ yêu cầu chờ hoặc từ chối theo chính sách đã công bố. Không cấp quyền admin cho client.

Chạy từ thư mục mã nguồn đã cài dependency, trong terminal vận hành có quyền truy cập riêng. Ví dụ trên development:

```sh
node --env-file=server/.env.local --import tsx scripts/review.mjs list
node --env-file=server/.env.local --import tsx scripts/review.mjs inspect "$OWNER_UUID" "$DIGEST"
```

Lấy UUID và đủ 64 ký tự digest từ đúng hồ sơ. Đối chiếu tiền, thời gian, linh kiện, từng máy và hợp đồng. Lưu quyết định theo quy trình vận hành. Chọn duy nhất một lệnh dưới đây cho đúng bản đã xem.

```sh
node --env-file=server/.env.local --import tsx scripts/review.mjs approve "$OWNER_UUID" "$DIGEST" --confirm
node --env-file=server/.env.local --import tsx scripts/review.mjs reject "$OWNER_UUID" "$DIGEST" --confirm
```

Với môi trường từ xa, bỏ `--env-file=server/.env.local` và cung cấp `APP_ENV`, `CONFIRM_PROJECT` là project ref chính xác, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `DATABASE_ADMIN_URL` và `DB_CA_BASE64` qua trình quản lý bí mật. Dùng direct connection hoặc session pooler 5432 đúng project. Lệnh `npm run review -- list` sử dụng biến môi trường đã nạp. Không để lộ kết quả kiểm tra trong log công cộng.

## Bảo toàn dữ liệu

- `server/legacy.ts` kiểm tra độ sâu, trường lạ, số, ID, kho, đơn, vị trí, dây, cấu hình, giá trị hợp đồng và số tiền. Giới hạn nhập gồm 512 máy, 2.048 vị trí máy, 4.096 dây, 10.000 hợp đồng, 20.000 thư và độ sâu 24. Không tự cắt tệp lớn. Vị trí đang cầm được xử lý theo phục hồi của v23, thông số suy ra được tính lại. Mốc thời gian được đặt lại theo server để tránh trả thưởng hai lần.
- `/import` khóa hồ sơ và khóa theo SHA-256 của JSON đã sắp khóa. Bản sao vào Storage tại `garage-imports/<owner>/<digest>.json`, cấm ghi đè. Nếu ghi Storage xong nhưng transaction bị hủy, lần gửi lại kiểm tra digest bản đã có. PostgreSQL giữ ràng buộc duy nhất theo tài khoản và digest. Hai tệp khác định dạng khoảng trắng nhưng cùng nội dung dùng chung digest.
- Duyệt chỉ chuyển `review` sang `approved` hoặc `rejected`. `/bootstrap` khóa hàng, đọc lại bản sao, kiểm tính toàn vẹn và chạy lại xác thực. Trạng thái `committed`, snapshot, thiết lập, biên nhận, PC, AI, kho và hợp đồng được ghi trong cùng transaction. Mọi lần gửi lặp đều trả bản cloud hiện tại hoặc lỗi xung đột.
- Nếu lỗi, giữ bản gốc. Kiểm tra `migration_records`, `player_saves`, `transactions` và `audit` theo chủ tài khoản bằng kênh quản trị. Không sửa trực tiếp JSON, không cấp thêm tài sản và không xóa biên nhận để thử lại.

Chạy `npm run test:migration` và `node --import tsx tests/online/export.mjs` trên stack thử. Xem thêm [báo cáo](testing.md).

