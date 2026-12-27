# BUILD AN AI • Garage

Chạy bằng Node.js 22.12+ hoặc Node.js 24 và trình duyệt hỗ trợ WebGL 2.

```sh
npm ci
npm run dev
```

Nhấp vào khung game để khóa chuột nếu trình duyệt yêu cầu. Di chuột để nhìn quanh, lăn để thu phóng. Nếu trình duyệt chặn khóa chuột, giữ nút trái và kéo để xoay. Dùng WASD để di chuyển, giữ Shift để chạy, Space để nhảy. Esc mở menu và thả chuột. Nhấn Tiếp tục để khóa lại.

Đưa tâm ngắm vào đồ vật trong tầm 2,4 m (2,55 m ở bàn). E tại bàn mở PC Builder và đổi trạng thái đèn. Dùng L để bật hoặc tắt đèn khi đang lắp máy. E tại kệ hoặc thùng mở góc xem hàng, F lấy hoặc trả hộp. E lần nữa để rời kệ hoặc đóng thùng. Q hoặc WASD rời góc xem mà vẫn giữ trạng thái đồ vật.

## PC Builder 3D

- Mở cửa hàng bằng B hoặc kho bằng I, bấm hình có nhãn 3D để xem từng linh kiện. Esc trở về danh sách. Xem trước không trừ tiền hay thay đổi kho.
- Khi đã đặt case, dùng Z chuyển qua lại giữa góc lắp ráp trên bàn và góc xem 360°. Kéo chuột trái để xoay, chuột phải hoặc Shift + kéo để dịch khung hình, lăn để zoom. Chọn linh kiện trên mô hình hoặc trong cột cấu hình để xem riêng. R trở về toàn bộ PC.
- C mở hoặc đóng nắp. Khi nắp đang đóng, nút Ẩn kính chỉ thay đổi cách hiển thị. Hãy mở nắp để thao tác. V chuyển sang đấu dây, F2 xem màn hình nếu PC đang chạy.
- Bộ tản Aera Glacier 240 dùng cùng vị trí tản CPU và quy tắc socket như các mẫu khác. Có thể đổi màu RGB hoặc chọn chuyển màu. Cài đặt lưu riêng ở garage.rgb. Đèn và tốc độ quạt theo trạng thái nguồn của máy.
- Tổng giá trị cộng giá từng linh kiện đã lắp. Công suất ước tính dùng công thức của hệ thống AI. Kiểm tra lỗi nguồn và POST ở V.

Mô hình tạo bằng Three.js trong src/Assembly/parts, tính theo milimét. Các chi tiết tĩnh ghép theo vật liệu, rotor độc lập, mô hình dùng chung buffer và chỉ khởi tạo khi cần. Ở khoảng cách trên 2,2 m, bỏ qua chi tiết có bán kính dưới 4,9 mm. Không thay đổi điểm lắp hay collider.

Để kiểm thử đồ họa, chạy npm run dev và node models-test.mjs với cổng 3000. Chạy node catalog-test.mjs và PREFIX=After node visual-test.mjs, thêm COOLER=aio PREFIX=AIO để thử tản nước, RGB, góc quay, từng linh kiện và nắp kính. Các kịch bản dùng Chromium độc lập với dữ liệu thử, lưu ảnh tại ../Graphics. Có thể chỉ định URL và CHROMIUM qua biến môi trường.

## Phase 2 • Cửa hàng và giao hàng

- Nhấn B để chọn linh kiện. Lọc theo nhóm, thêm hàng, dùng dấu cộng hoặc trừ để điều chỉnh số lượng. Đặt hàng trừ tiền trong game ngay khi xác nhận. Không có thanh toán tiền thật.
- Nhấn O để xem các đơn. Hàng tới sau khoảng 12 giây khi tab game đang hiển thị. Mở cửa hàng hoặc kho vẫn cho phép giao hàng. Tạm dừng game sẽ dừng giao hàng.
- Nhấn Esc để đóng bảng. Khi hàng tới, đi đến cửa cạnh bàn làm việc. Ngắm kiện dán băng xanh, nhấn E để nhận tất cả các đơn đã đến. Nếu đang đứng chắn vị trí giao, hãy lùi ra.
- Nhấn I để xem số lượng và thông số linh kiện đã nhận. Các hộp cầm bằng F được hiển thị riêng.
- Trình duyệt lưu số dư, thời gian, trạng thái đèn và thùng, hộp đang cầm, đơn hàng và kho trong localStorage. Giỏ hàng chưa thanh toán và vị trí người chơi không được lưu. Dữ liệu chỉ có trên cùng trình duyệt và địa chỉ web. Nên chơi trong một tab.

## Phase 3 • Lắp ráp PC trên bàn

Một cấu hình mẫu có giá $968 gồm Airflow M1, B650 Plus, Ryzen 5 7600, Viper 16 GB, Frost Tower, RTX 4060, Nova 1 TB và Flux 650 W. Nhận kiện trước khi lắp.

1. Nhìn vào bàn, nhấn E. Trỏ vào Airflow M1 ở danh sách trái rồi nhấn E để cầm. Đưa con trỏ vào viền vàng trên thảm, đợi chuyển xanh rồi nhấn E. Nhấn C để mở nắp.
2. Di chuột qua danh sách để xem linh kiện trên khay bên trái. Nhấn E khi trỏ vào món trong danh sách hoặc trên khay. Có thể nhấp trực tiếp vào danh sách, hoặc dùng nút Cầm tại bàn trong kho I.
3. Di chuột để chỉnh vị trí. R xoay 90 độ quanh trục đứng. X trả linh kiện đang cầm. Khi đích chuyển xanh, nhấn E để lắp. Linh kiện chỉ bị trừ khi lắp thành công.
4. Lắp mainboard trước những linh kiện phụ thuộc vào nó. Lắp CPU trước tản nhiệt. Mỗi bộ RAM chứa hai thanh, lắp vào một trong hai cặp khe. Kiểm tra thông số AM4 và DDR4 trên B550 hoặc AM5 và DDR5 trên B650.
5. Để hoàn thành, cần case, mainboard, CPU, tản nhiệt, ít nhất một bộ RAM, GPU, PSU, ít nhất một ổ M.2, SSD SATA hoặc HDD và quạt. Airflow M1 có sẵn ba quạt. Có thể gắn thêm quạt 120 mm.
6. Nhấn C để đóng nắp kính. Nhấn Q hoặc WASD để rời bàn. Muốn tháo, mở nắp và nhấp mũi tên ↶ ở bên phải tên linh kiện. Tháo các bộ phận phụ thuộc trước. Có thể trả cả case trống vào kho.
7. Cấu hình, tiến độ và nắp case lưu cùng dữ liệu Phase 2. Khi quay lại, linh kiện đang cầm nhưng chưa lắp vẫn ở trong kho.

## Phase 4 • Đấu dây, cấp nguồn và BIOS

1. Tại bàn, nhấn V để chuyển giữa lắp ráp và đấu dây. Mở nắp bằng C. Danh sách dây thay đổi theo cấu hình. Chọn dây ở bên trái, đưa đầu cắm đến cổng cùng số trên case rồi nhấp hoặc nhấn E. X trả dây. Nhấp lại tên dây đã nối để tháo.
2. Nối ATX 24 chân, EPS cho CPU, PCIe cho GPU, quạt CPU, quạt case, nút nguồn và USB mặt trước. Nếu có quạt phụ thì nối thêm SYS_FAN2. Mỗi ổ SATA cần dây dữ liệu riêng và dây nguồn. Ổ M.2 lấy điện trực tiếp từ mainboard.
3. Xem lỗi ở bảng Kiểm tra PC. Khi đã đủ phần cứng và dây cấp nguồn, bật PSU rồi nhấn Power hoặc P. Nếu thiếu ổ lưu trữ, POST sẽ dừng và BIOS báo lỗi. Tắt máy, tắt PSU, nhấn V để lắp ổ, nối dây nếu cần rồi thử lại. Muốn tháo một linh kiện, cần ngắt dây của nó trước.
4. Sau khi POST thành công, kiểm tra phần cứng trên màn hình và chọn ổ đích. F2 chuyển giữa màn hình và case khi máy đang chạy ở chế độ đấu dây. Q rời bàn. Game lưu dây, công tắc, trạng thái khởi động và ổ đã chọn trong cùng bản lưu. Máy cũ từ Phase 3 bắt đầu với PSU tắt và chưa nối dây.
5. Nhiệt độ và RPM là thông số mô phỏng trong game.

## Phase 5 • Aurora OS trên màn hình 3D

Aurora OS là hệ điều hành mô phỏng trong Garage. Mọi thao tác chỉ ảnh hưởng đến bản lưu game. Máy thật của bạn không bị cài phần mềm hay thay đổi ổ đĩa.

1. Nếu đã có PC đang bật từ Phase 4, nhấn E ở bàn rồi F2 để nhìn màn hình. Nếu máy đang tắt, nhấn V và làm theo hướng dẫn cấp nguồn ở trên.
2. Sau POST, chọn một ổ trên thanh dưới màn hình. Nếu đã chọn từ Phase 4, có thể cài ngay hoặc nhấn **Đổi ổ**. Nhấn **Cài Aurora OS** để bắt đầu. Bản cài đặt dùng 24 GB dung lượng mô phỏng.
3. Chờ sao chép, cấu hình và xác minh. Game lưu tiến độ sau mỗi 5%. Nếu mất điện, bật lại máy với đúng ổ để tiếp tục. Sau khi cài xong, máy tự khởi động lại, kiểm tra POST rồi mở Desktop.
4. Nhấp vào thanh ứng dụng ngay trên màn hình 3D. **Hệ thống** hiện cấu hình, nhiệt độ, tốc độ quạt và cho phép khởi động lại hoặc tắt máy. **Ổ đĩa** hiện dung lượng trống và ổ khởi động. **Máy tính** thực hiện phép tính cơ bản. **Hình nền** lưu lựa chọn trên ổ hiện tại. Nhấn dấu trừ để thu nhỏ, chọn lại biểu tượng để mở hoặc nhấn dấu nhân để đóng.
5. Nhấn **BIOS** để kiểm tra phần cứng, **Desktop** để quay lại. Từ BIOS, dùng **Đổi ổ** để cài trên ổ khác hoặc khởi động bản đã có. F2 chuyển giữa case và màn hình. Q rời bàn mà vẫn để PC chạy.
6. Dữ liệu hệ điều hành gắn với mã mẫu ổ trong danh mục Phase 2. Các ổ cùng mã dùng chung bản cài đặt và hình nền vì kho chưa theo dõi số sê-ri từng chiếc. Nếu tháo ổ khởi động, máy kiểm tra lại phần cứng và yêu cầu chọn ổ khác hoặc báo thiếu ổ. Lắp lại đúng mẫu để dùng bản cài cũ.

## Phase 6 • Huấn luyện với AI Lab

Mở máy đã cài Aurora OS, nhấn E tại bàn rồi F2. Nhấp **AI Lab** ở cuối thanh ứng dụng. Không cần tài khoản hay tải dữ liệu lên.

1. Chọn mạng phân loại và bộ dữ liệu. **Hai cụm** có 256 điểm và hai nhóm chồng lấn một phần. **Đồng tâm** có 512 điểm tạo thành hai vòng. **Xoắn ốc** có 1.024 điểm với đường biên phức tạp hơn. Mỗi bộ có thêm 128 điểm riêng để kiểm tra.
2. Đọc tốc độ và thời gian dự kiến rồi nhấn **Huấn luyện**. Các thông số phần cứng là quy tắc mô phỏng trong game. GPU và CPU quyết định tốc độ cơ sở, RAM bổ sung tăng tốc và ổ hệ thống M.2 nhanh hơn SATA hoặc HDD. Không dùng con số này để đánh giá máy thật.
3. Mỗi lượt có 30 vòng. Mạng nơ-ron học từ các tọa độ ngay trong trình duyệt. Các điểm biểu thị nhãn thật, màu nền biểu thị vùng mô hình dự đoán. Độ chính xác càng cao và sai số (Loss) càng thấp thì kết quả trên tập kiểm tra càng tốt.
4. Dùng **Tạm dừng**, **Tiếp tục** hoặc **Hủy lượt**. Hủy cần xác nhận. Thu nhỏ, đóng cửa sổ hoặc rời bàn vẫn cho phép huấn luyện khi máy chạy. Mở BIOS, tạm dừng game, vào cửa hàng hoặc tắt máy sẽ dừng tính toán. Không có tiến độ ngoại tuyến.
5. Game lưu sau mỗi vòng. Khi trở lại đúng ổ Aurora OS, máy sẽ tiếp tục nếu đủ cấu hình và bạn chưa chủ động tạm dừng. Khi thay linh kiện yếu hơn, hãy xem yêu cầu bộ nhớ trong AI Lab. Có thể lắp lại linh kiện phù hợp hoặc hủy lượt hiện tại.
6. **Lịch sử** giữ năm kết quả mới nhất kèm trọng số trên mỗi mã mẫu ổ. Chọn **Lượt mới** sau khi hoàn thành để thử cấu hình khác. Trình duyệt lưu dữ liệu cục bộ như các phase trước.

| Mô hình | Nơ-ron lớp ẩn | VRAM tối thiểu | RAM tối thiểu |
| --- | ---: | ---: | ---: |
| MLP Mini | 4 | 4 GB | 8 GB |
| MLP Plus | 12 | 8 GB | 16 GB |
| MLP Pro | 32 | 12 GB | 32 GB |

## AI Core • AI cá nhân trên Aurora OS

Sau khi PC vào Aurora OS, nhấn E ở bàn và F2 để xem màn hình. Nếu chưa có AI, chọn biểu tượng, đặt tên và nhấn **CREATE AI**. AI chính đi theo bản lưu của người chơi. Nút **Desktop** và **AI Core** chuyển qua lại giữa hai giao diện. AI Lab vẫn dùng cho các thí nghiệm phân loại điểm ở Phase 6.

- **HOME** hiển thị tên, thế hệ, tốc độ kiếm tiền, năng lực tính toán (CP), bộ nhớ, nhiệt độ, mức dùng nguồn ước tính và tổng thu nhập.
- **TERMINAL** cho phép chọn chương trình đã mở và nhấn **WAKE IT UP**. **PAUSE** dừng AI. **RESUME** tiếp tục. Khi đổi chương trình, hãy nhấn chạy lại. Mỗi chương trình giữ điểm riêng.
- **LEAVE COMPUTER** hoặc Q trả bạn về góc nhìn thứ nhất. AI tiếp tục chạy khi PC vẫn bật. Hoàn thành một chu kỳ sẽ bắt đầu chu kỳ tiếp theo. Nút **EVOLVE** xuất hiện sau khi hoàn thành chu kỳ đầu của thế hệ hiện tại. Tiến hóa giữ lại điểm cũ và chọn chương trình mới.
- **AI PROFILE** hiển thị các kỹ năng, tổng số chu kỳ và thời điểm mở từng thế hệ theo thời gian huấn luyện tích lũy. **BROWSER** chứa hướng dẫn về phần cứng và cách tính tiền.
- Nếu thiếu RAM hoặc VRAM, chọn lại một chương trình cũ đủ cấu hình để kiếm thêm tiền. Tắt máy, ngắt PSU và tháo dây liên quan trước khi thay linh kiện. Sau khi khởi động, PC tính lại hiệu suất theo cấu hình mới.

| Gen | Chương trình | Kỹ năng | Điểm mỗi chu kỳ | RAM / VRAM | Hệ số thu nhập |
|---|---|---|---:|---|---:|
| 0 | Autocomplete | Smarts | 100 | 8 / 4 GB | ×1 |
| 1 | Talk | Talk | 140 | 16 / 6 GB | ×1,65 |
| 2 | Homework | Homework | 200 | 16 / 8 GB | ×2,5 |
| 3 | Coder | Code | 300 | 32 / 8 GB | ×4 |
| 4 | Advanced AI | Chia đều bốn kỹ năng | 500 | 32 / 12 GB | ×6 |

### Tiền và thời gian

Thu nhập khởi điểm là 1,25 USD mỗi giây ở 100 CP với ổ M.2, chưa có điểm kỹ năng. Game tính theo giây thực, nhân với hiệu suất CPU, GPU, RAM, ổ hệ thống, nhiệt độ, thế hệ và tổng kỹ năng. Các khoản được làm tròn tới cent rồi ghi vào cùng số dư dùng để mua linh kiện. Tốc độ xử lý giảm khi nhiệt độ vượt 80 °C. Quạt phụ hạ nhiệt khi máy chịu tải lâu.

Khi mở lại trang, game bù tối đa 8 giờ nếu AI đã chạy trên PC đủ cấu hình và Aurora OS đang hoạt động. **PAUSE trong TERMINAL** hoặc tắt PC để dừng cả thu nhập ngoại tuyến. Dữ liệu lưu trên trình duyệt tại địa chỉ đang chơi. Chỉ mở một tab để tránh ghi đè. AI Core mô phỏng phát triển kỹ năng bằng các chỉ số trong game. Các thế hệ không cung cấp dịch vụ tạo văn bản, chat hay viết mã ngoài game.

## Kiểm tra và đóng gói

- `npm run build` kiểm tra TypeScript và tạo thư mục `dist` với đường dẫn tài nguyên tương đối. Phục vụ thư mục đó bằng HTTP hoặc webview có hỗ trợ ES module và WebGL 2.
- Khi máy chủ phát triển đang chạy, dùng `URL=http://localhost:5173 CHROMIUM=/usr/bin/chromium npm test`. Thay URL và đường dẫn Chromium theo máy. Mặc định bài kiểm tra dùng cổng 3000.
- Tài nguyên được tạo trong game hoặc đóng gói cục bộ. Chưa có trình cài đặt PC.

## Mở rộng

- Core/Game quản lý vòng lặp, thiết bị nhập và pause. Core/shapes gộp hình học tĩnh theo vật liệu để giảm số lượt vẽ.
- Player/movement xử lý di chuyển trên mặt đất, giữ va chạm ngang trong lúc nhảy. Không tải model nhân vật vào cảnh.
- Camera/firstPerson đặt mắt cao 1,70 m và nội suy đến các vị trí thao tác trong stations.
- Environment/layout mô tả khối va chạm theo mét. Khi thêm đồ nội thất, cập nhật cả hình học và khối va chạm.
- Interaction/manager kiểm tra tia từ tâm nhìn, chọn vùng trúng gần nhất và xử lý hành động. Các hộp có trạng thái lấy và trả riêng trong Data/game.
- UI/Hud nhận trạng thái từ Core. Economy/wallet định dạng USD. Lượt chơi đầu tiên bắt đầu với 1.500 USD lúc 08 giờ, mỗi 6 giây mô phỏng tương ứng 1 phút.
- Shop/catalog khai báo linh kiện, đơn giá và thông số. Shop/orders xử lý thanh toán, giao hàng và nhận một lần. Data/game quản lý trạng thái lưu cục bộ.
- Assembly/system định nghĩa các điểm lắp theo milimét, tương thích và giao dịch với kho. Assembly/models dựng mô hình. Assembly/bench chiếu tia từ con trỏ vào mặt lắp trong không gian 3D. Assembly/Workbench quản lý hiển thị và chuyển động.
- Power/ports định nghĩa các cổng và đường dây. Power/diagnostic kiểm tra cấu hình và điều kiện chuyển trạng thái. Power/controller quản lý nguồn, âm thanh và quá trình POST. Power/Monitor hiển thị BIOS trên màn hình 3D.
- OS/session quản lý cài đặt, chọn ổ khởi động, khôi phục và máy tính bỏ túi. OS/display vẽ Desktop lên texture của monitor. Power/Monitor chuyển tọa độ UV của điểm nhấp thành tọa độ ứng dụng.
- AI/training tạo mẫu có thể tái lập, cập nhật trọng số qua lan truyền ngược và đo sai số trên tập kiểm tra. AI/Lab vẽ giao diện, bản đồ phân loại và đồ thị. OS/session điều phối từng vòng theo cấu hình PC và lưu vào ổ Aurora OS hiện tại.
- Companion/manager xử lý đồng hồ và thao tác. Companion/config chứa hệ số cân bằng và điều kiện nâng cấp. Companion/generation, statistics, training, compute và storage quản lý thế hệ, điểm, tiến trình, hiệu suất và khôi phục. Economy/income tính tiền theo cent. Companion/screen vẽ giao diện trên monitor.
- personal-rules.mjs kiểm tra năm thế hệ, ảnh hưởng phần cứng, nhiệt độ, tiền và thời gian ngoại tuyến. personal-test.mjs điều khiển Chromium để tạo AI trên Aurora OS, rời bàn, tiến hóa, nâng cấp GPU và tải lại.

## Workshop • đồ họa xưởng

- Kiến trúc trong `Environment/shell.ts`, bàn và ghế trong `Environment/detail.ts`, đóng gói và nội thất trong `Environment/props.ts`. `Environment/kit.ts` quản lý PBR, các vật liệu dùng chung và gộp lưới theo vật liệu và cờ bóng. Các phần chuyển động, vật phẩm có thể cầm và màn hình được giữ riêng.
- Bốn bộ vật liệu PBR và toàn cảnh sân ngoài là tài nguyên CC0 đã chuyển sang WebP. Xem `public/surfaces/LICENSE.txt`. Ảnh sản phẩm tạo từ mô hình trong game. Để kết xuất lại, chạy Vite ở cổng 5177 và dùng `node product-renders.mjs`.
- Esc mở tùy chọn độ phân giải 3D. Tiết kiệm, Chuẩn và Cao giới hạn tỉ lệ điểm ảnh ở 0,75 / 1 / 1,5. Tùy chọn lưu ở `garage.resolution`. Trong chế độ xem 360°, nút Vỏ máy chuyển giữa Graphite và Frost, lưu ở `garage.finish`. Đèn RGB theo nguồn và tốc độ quạt của máy.
- Ảnh khu vực từ `URL=http://localhost:3000 PREFIX=After node tour.mjs`. Dùng thêm `EXTRA=1` cho Browser, BIOS, Desktop, cài đặt và AI Lab. Bản kiểm thử tạo một trình duyệt độc lập có sẵn máy dùng Glacier 240, 32 GB RAM và RTX 4070. Chạy cùng kịch bản với bản cũ và `PREFIX=Before`, sau đó chạy `node comparison.mjs` để tạo tệp so sánh ngoại tuyến từ PNG gốc trong thư mục `../Proof`.
- Với Vite đang chạy trên cổng 3000, `node geometry-test.mjs` kiểm tra bán kính hữu hạn và số tam giác qua bước gộp lưới. Trong bản này, 2.600 mesh tĩnh của ba nhóm kiến trúc, bàn và kho gộp còn 103 với 131.108 tam giác. Số này không tính vật động, PC và các lượt vẽ bóng. Thử nghiệm Chromium kết xuất bằng phần mềm không đại diện cho FPS của GPU rời.

## Graphics Overhaul 02

- Garage có ray treo cáp, đường ống, cuộn hơi, máy khoan, thiết bị đo và hộp dụng cụ. Tường hai màu, vạch sơn sàn, cửa nhận hàng, nhãn thùng và mặt bàn dùng chung nhận diện Aera.
- Bóng tiếp xúc của vật thể tĩnh được tính trước trên 7 bề mặt. Phản chiếu trên sàn mô phỏng các ô cửa và đèn trần theo hướng nhìn. Các vật di động không được phản chiếu đầy đủ.
- PC có vỏ GPU vát cạnh, lá tản nhiệt, đầu cắm và tụ trên bo mạch, RAM có giáp, ống AIO, đai giữ dây, quạt và màn hình bơm đọc thông số máy. Góc mở đầu khi xem bộ AIO được hạ thấp để thấy quạt nóc. Các thao tác lắp ráp và điểm nối vẫn dùng hệ thống cũ.
- Nhấn Esc để xem FPS gần nhất và chọn Tự động nếu muốn. Độ phân giải 3D giảm từng nấc khi dưới 42 FPS và phục hồi sau 4 kỳ đo trên 57 FPS. Ba mức cố định vẫn dùng được. Không thay lựa chọn đã lưu.

### Tái tạo ảnh và đo hiệu năng

Chạy từ thư mục dự án, đặt CHROMIUM nếu trình duyệt nằm ngoài /usr/bin/chromium. Mỗi lần chụp dùng một hồ sơ trình duyệt tạm. Chạy lần lượt với bản cũ ở cổng 3000 và bản mới ở 3001.

```sh
URL=http://localhost:3000 PREFIX=Before node overhaul.mjs
URL=http://localhost:3001 PREFIX=After node overhaul.mjs
node compare02.mjs
STATS=1 TEST_DPR=.5 URL=http://localhost:3001 node overhaul.mjs
node resolution-test.mjs
```

Ảnh nằm ở ../Overhaul02 và trang so sánh độc lập ở ../Overhaul-02.html. Khi thay đổi hình học cố định, chạy Vite tại http://127.0.0.1:4211 rồi chạy `node tools/bake.mjs` trên Linux có Embree 4, g++, OpenMP và ImageMagick. Đã có sẵn bản đồ bóng trong public nên người chơi không cần cài các công cụ này.

### Đo với bản công khai v10

Chromium WebGL2, màn hình 1440 × 900, TEST_DPR=.5 cho thống kê lệnh vẽ. Cột tam giác tính cả các lượt vẽ lại.

| Cảnh | Lệnh trước → sau | Tam giác trước → sau |
| --- | ---: | ---: |
| Garage | 312 → 297 | 237004 → 274700 |
| Xem PC | 185 → 166 | 140030 → 176124 |
| Bàn lắp | 253 → 246 | 263782 → 319904 |

Mẫu ngắn 12 khung ở DPR 1 trên Mesa llvmpipe dựng bằng CPU cho Garage 1,31 → 1,43 FPS và xem PC 2,87 → 2,81 FPS. Góc xem PC đã đổi. Phép đo này chỉ giúp kiểm tra tải trong môi trường thử, chưa xác định FPS trên GPU thực.

## Phase 8 · Hạ tầng phòng máy

Nhấn **H** hoặc nhìn vào tủ điện bên phải Garage và nhấn **E**. Đóng bằng H hoặc Esc. Khi mở bảng, thời gian mô phỏng phòng và thu nhập AI Core vẫn tiếp tục. Dùng Esc ở Garage để tạm dừng toàn bộ.

- **Điện**. Số W của PSU là giới hạn đầu ra. Tải tại ổ cắm tính cả hao hụt chuyển đổi. Mức cảnh báo là 85%. Vượt công suất sẽ ngắt cầu dao. Đổi sang quạt hoặc nâng cấp tủ, đóng cầu dao rồi bật lại PSU và nhấn Power tại bàn.
- **Mạng**. Tốc độ AI Core phụ thuộc khâu chậm nhất trong gói Internet, bộ định tuyến và bộ chuyển mạch. Rút cáp hay tắt Internet sẽ ngừng tiến độ và thu nhập. Cắm lại để tiếp tục chương trình đang chạy. AI Lab dùng dữ liệu trên máy.
- **Nhiệt**. Quạt thông gió có sẵn. Mua điều hòa hoặc hệ thống chuyên dụng rồi chọn thiết bị để bật. Từ 30 °C, máy xử lý chậm dần. Trên 40 °C liên tục 15 giây, máy ngắt an toàn. Hạ nhiệt phòng xuống 32 °C hoặc thấp hơn để có thể bật lại. Không làm hỏng linh kiện.
- **Lưu game**. Giữ khóa build-an-ai.garage.v2. Save cũ tự nhận điện, mạng và quạt ban đầu miễn phí. Mô phỏng dùng bước một giây và giới hạn ngoại tuyến 8 giờ cùng AI Core.

Thông số và ngưỡng nằm trong src/Infrastructure/room.ts. Nâng cấp và chuyển trạng thái đi qua actions.ts. Mỗi giao dịch chốt thu nhập cũ trước khi đổi tải. Công suất và băng thông tức thời được tính lại từ linh kiện, thiết bị và kết nối đã lưu.

Chạy node infrastructure-rules.mjs để thử logic. Với máy chủ đã bật, đặt URL trỏ đến game rồi chạy node infrastructure-test.mjs để thử giao diện bằng Chromium và Playwright.

## Phase 9 · Garage nhiều máy · v16

Nhấn **M** để mở Garage 3D. Nhấp vào máy, ô vị trí hoặc thẻ trong Danh sách. Kéo để xoay, cuộn để phóng to và chọn **PC Builder** để thao tác trên đúng máy. Phím Q trả bạn về góc nhìn thứ nhất. Khi có kệ, ngắm máy và nhấn E hoặc nhấp chuột để chọn. Vị trí 01 là bàn chính. Màn hình tại bàn kết nối tới máy bạn chọn.

- Tạo PC tốn $65 cộng giá case và $35 nếu cần vị trí mới. Có thể mua trước vị trí trống, di chuyển máy bằng Bố trí. Sau 12 vị trí trên kệ đầu tiên, phòng tự mở rộng thêm từng khoang 24 chỗ.
- Sao chép giữ cấu hình và dây bên trong case, dùng linh kiện có sẵn rồi mua trực tiếp phần thiếu. Máy mới tắt nguồn, ổ trống, chưa gán AI. Hộp xác nhận liệt kê chi phí. Mua lẻ bằng B vẫn qua giao hàng như trước.
- Xóa máy cần xác nhận. Mọi linh kiện đã lắp về kho, AI dừng và về thư viện. OS và dữ liệu AI Lab trên máy đó bị xóa. Phí khởi tạo và mở kệ đã chi sẽ không hoàn lại. Trong kho I, xác nhận bán từng linh kiện với 60% giá niêm yết làm tròn xuống.
- Bật máy sau khi lắp và đi dây. Mở Aurora OS, tạo AI, chọn chương trình và chạy. Dừng AI trước khi chuyển sang máy trống hoặc cất vào thư viện. Có thể gán trước khi cài OS nhưng cần đủ phần cứng, OS và mạng để chạy. Các máy còn lại tiếp tục hoạt động khi bạn đổi máy.
- **H** quản lý điện, nhiệt và mạng chung. Ổ điện và dây mạng áp dụng riêng cho máy đã chọn. Hết cổng thì nâng cấp bộ chuyển mạch. Khi đạt cấp 3, có thể mua thêm mô-đun. Bộ làm mát bổ sung hoạt động ở chế độ chuyên dụng. Tải trên HUD là tổng thu nhập mỗi giây. Mất mạng làm AI Core ngừng kiếm tiền. Hạ tầng ngắt nguồn cần bật lại máy.
- Tổng số máy phụ thuộc vào ngân sách, hạn mức lưu của trình duyệt và bộ nhớ máy tính. Không nên mở hai tab chơi đồng thời. Dữ liệu vẫn lưu cục bộ theo địa chỉ trang với khóa cũ. Mục **Chơi mới** xóa cả Garage.

### Dữ liệu và kiểm thử

Danh mục gồm 116 mã trong src/Shop/products.ts. CPU, GPU dùng tên sản phẩm tham khảo. Tốc độ AI, giá, công suất, kích thước bản card và giới hạn trong game là số mô phỏng. Các dòng hư cấu có nhãn Giả lập. Kiểm tra kỹ socket, DDR, khe PCIe phụ, chiều dài GPU, kích thước PSU và công suất dư 20%. Đệm nhiệt nằm giữa CPU và tản. Card mạng cần khe phụ phù hợp. Builder chuẩn hóa hình học theo khay dùng chung, với hai vị trí bộ RAM và một vị trí mỗi loại ổ. Kiểm tra kích thước theo dữ liệu sản phẩm. Mô hình trên kệ dùng hình học chia sẻ giảm chi tiết so với Builder.

src/Fleet/model.ts quản lý ID, vị trí, phiên máy và chuyển đổi save. Ba trường pc, os, ai thuộc duy nhất máy activeId để tương thích v13. Mọi máy khác có bộ dữ liệu stored riêng trong fleet.byId. Dùng stateOf, choose và replace để truy cập theo ID. Mỗi hồ sơ AI chỉ có một chủ sở hữu. Chốt giao dịch qua operate và settle. Điện, mạng, nhiệt độ và thu nhập ngoại tuyến tính chung từng giây, giới hạn 8 giờ. POST, cài OS và AI Lab chạy khi mở game.

Chạy node fleet-rules.mjs để kiểm tra migration, linh kiện, kinh tế, bảo vệ, 40 AI và thu nhập. Với trình duyệt Chromium và game đang mở qua máy chủ, đặt URL, CHROMIUM rồi chạy node fleet-test.mjs và node fleet-perf.mjs. Các test dùng dữ liệu mẫu trong ngữ cảnh trình duyệt tách biệt. Phiên bản Node.js và cấu hình máy ảnh hưởng đến kết quả đo.

## v17 · Linh kiện chi tiết trong Garage

Máy đang chọn và mọi máy ở gần dùng chung hình học 3D với PC Builder, gồm các đầu cắm, dây đã nối, kính, tem linh kiện và quạt. Vỏ, RGB, nguồn và màn hình tản nhiệt đọc trạng thái riêng của từng máy. Các máy xa chưa được chọn dùng mô hình nhẹ. Dùng M rồi cuộn để xem sát linh kiện. Phiên bản này giữ định dạng và khóa lưu của v16.

Chạy garage-detail.mjs với URL công khai của bản cần chụp và biến OUT chỉ thư mục ảnh. Bài thử nạp cùng cấu hình mẫu, dùng cùng kích thước trình duyệt, thao tác xoay và zoom cho cả hai phiên bản.

## Aurora OS 2.0 · v18

Nhấn M, chọn PC đã khởi động vào Aurora OS rồi bấm **Bàn làm việc**. **Vào máy** mở khu lắp ráp. Với máy mới, mở **Dây, nguồn & BIOS** để cấp điện, POST và cài hệ điều hành.

Bấm biểu tượng Aurora trên thanh trên hoặc ở đầu dock để mở Start. Gõ tên ứng dụng có dấu hoặc không dấu rồi nhấn Enter. Escape đóng Start. Nhấp phải lên màn hình mở menu nhanh. Bấm vào đồng hồ hoặc chuông để xem trạng thái mạng, tác vụ AI và thu nhập.

Bấm biểu tượng trong dock để mở, chuyển, thu nhỏ hoặc khôi phục. Các nút trên thanh tiêu đề thu nhỏ, phóng to và đóng. Có thể kéo tiêu đề cửa sổ thường. AI Core gắn ở giữa màn hình để căn chính xác ô nhập tên. Đóng cửa sổ không dừng tác vụ chạy nền. Phiên cửa sổ và máy tính cầm tay thuộc từng PC trong lần chơi. Khi khởi động lại, Desktop mở trống.

Cài đặt lưu theo ổ hệ thống của mỗi PC. Adaptive dùng kính sáng khi chọn Bình minh và kính tối cho Cực quang, Chạng vạng. Light và Dark khóa chế độ. Hệ thống hiển thị tải CPU và GPU ước tính từ hệ số tải trong mô phỏng điện, RAM yêu cầu của các tác vụ AI, điện tại ổ cắm, nhiệt độ và quạt. Tệp liệt kê các ổ đang gắn và dung lượng dành cho hệ điều hành, AI Core theo mô hình lưu trữ trong game.

Kiểm thử bổ sung bằng node aurora-rules.mjs và node aurora-test.mjs. Bài thử trình duyệt dùng URL trỏ tới game, CHROMIUM trỏ tới trình duyệt, AURORA_SHOTS chỉ thư mục nhận ảnh.

## Phase 10 · Kinh doanh AI · v19

Mở Aurora OS bằng M → Bàn làm việc trên máy đã cài hệ điều hành, có điện và mạng.

1. Nhấp phong bì phía trái dock để mở Aurora Mail hoặc cặp tài liệu phía phải để mở Contract Hub. Cả công ty dùng chung một sổ hợp đồng. Chọn thư để đọc và nhận hoặc từ chối. Mục Đã gửi ghi lại quyết định và lần bàn giao.
2. Trong Contract Hub, nhấp từng bộ lọc để chuyển giá trị, nhấp đến giá trị đầu để bỏ lọc. Tìm theo tên, khách hàng, loại AI hoặc mã #. Nhấn Enter để rời ô tìm kiếm.
3. Nhận dự án, chọn PC và MLP bằng các mũi tên rồi bấm Bắt đầu huấn luyện. Mỗi máy nhận một lượt trong AI Lab. AI Core trên máy đó tạm ngưng kiếm tiền khi Lab chiếm tài nguyên. Những máy khác có thể nhận dự án riêng. Có thể tạm dừng hoặc hủy lượt trong AI Lab trên máy được giao.
4. Vào Công việc → Chi tiết để xem độ chính xác và loss trên 128 mẫu kiểm định. Nếu chưa đạt, chọn mô hình khác để train lại. Sau khi đạt, bấm Bàn giao trước hạn. Xem hóa đơn trong Lịch sử và đánh giá qua thư.

Đồng hồ trò chơi điều khiển thời hạn, thư mời và sàn. Một phút game ứng với 6 giây mô phỏng. Đóng game dừng thời hạn và AI Lab. Thu nhập ngoại tuyến của AI Core vẫn theo quy tắc cũ khi máy đủ điều kiện. Giữ nguyên khóa save v18. Hệ thống chỉ dùng email và khách hàng trong game.

Năm nhóm dự án sử dụng MLP của game để phân loại cặp đặc trưng tổng hợp cho ý định, biên ảnh, tín hiệu âm, xu hướng và cảm biến. Không gửi dữ liệu ra ngoài. Kiểm định lại trọng số trước khi thanh toán. Mỗi tiêu chí thưởng thêm 5% và 1 uy tín nếu vượt ngưỡng chính xác ít nhất 3,5 điểm phần trăm hoặc giao trong nửa đầu thời hạn. Các mốc uy tín là 5, 15, 35 và 70.

Kiểm tra quy tắc bằng node business-rules.mjs. Để kiểm thử trên màn hình 3D, chạy node business-test.mjs với URL trỏ tới game và CHROMIUM trỏ tới Chromium. AURORA_SHOTS chỉ thư mục nhận ảnh. Bài thử dùng hồ sơ trình duyệt tách biệt.

## v20 · Bố trí Garage và đi dây

1. Nhấn **M**, chọn máy rồi bấm **Bố trí**. Kéo chuột phải để dịch góc nhìn, cuộn để zoom. Nút hình tâm ngắm đưa máy về giữa khung hình.
2. Bấm **Cầm PC** và xác nhận tháo dây. Máy mất điện sẽ tắt. Dây về kho theo đúng mã. Chọn sàn, bàn hoặc kệ, di chuột và dùng **R** hoặc **Shift + R** để xoay 15°. Màu đỏ báo vị trí bị chặn. Khi vùng đặt chuyển xanh, nhấp trái hoặc nhấn Enter. Esc trả máy về vị trí cũ. Dây đã tháo vẫn ở kho.
3. Chọn dây trong kho của bảng Bố trí hoặc dùng **I**. Khi thiếu dây, nhấn **B**, mua dây và nhận hàng. Dây điện 2 m và 12 m có giá $6 và $19. Ethernet 2 m và 12 m có giá $4 và $14. Máy tạo thêm cần cấp dây riêng.
4. Nhấp cổng sáng trên PC, màu cam cho nguồn và xanh lam cho Ethernet. Nhấp để tạo điểm rẽ. Chỉnh cao độ trước khi đặt từng điểm, đi vòng qua chân bàn và đưa dây lên trước mép bàn. Nhấp ổ đích đang sáng rồi **Xác nhận nối**. Nút **Tới tủ điện và mạng** đưa góc nhìn đến cổng tường. Các cổng trên bàn và kệ dùng chung hạ tầng điện và mạng của Garage.
5. Chọn dây trên hình hoặc theo số trong bảng để sửa tuyến, dời hoặc xóa điểm, đổi cổng hoặc tháo. Muốn thay dây, tháo trước rồi chọn dây khác. Kiểm tra cầu dao, giới hạn công suất và số cổng bằng **H**. Sau khi cấp điện lại, bật máy trong quản lý Garage. Các hạn hợp đồng vẫn tiếp tục theo đồng hồ game.

Kiểm tra bằng `node workshop-rules.mjs`. Với server đang chạy, đặt biến URL tới game và CHROMIUM tới trình duyệt rồi chạy `node workshop-test.mjs`. Save v19 dùng lại khóa cũ. Máy đã nối được chuyển sang dây ngắn tương ứng một lần.

## v21 · Cầm PC và cắm dây ở góc nhìn thứ nhất

- Đi lại gần, nhìn vào case đã lắp rồi nhấp trái hoặc nhấn F. Xác nhận nếu máy đang nối dây. Dùng WASD khi đang ôm máy, nhìn xuống vùng đặt, R hoặc Shift + R để xoay, nhấp trái để đặt. Nhấn Q để hủy. Dây đã tháo vẫn về kho.
- Dây có sẵn trong kho hiện thành từng mẫu trên sàn phía trước, bên phải điểm vào Garage. Mỗi mẫu đại diện cho một loại còn hàng. Nhấp dây để cầm hoặc mở I và chọn Cầm dây. Nếu thiếu, nhấn B để mua và nhận hàng.
- Ngắm cổng sáng trên PC hoặc ổ đích và nhấp trái. Đi đến đầu còn lại, nhấp để cắm. Có thể nhấp mặt sàn hoặc bàn để thêm điểm rẽ, Z để bỏ điểm cuối. Khi đang rảnh tay, ngắm đúng đầu cắm và nhấp để rút. Q cất dây về kho. M vẫn mở trình chỉnh tuyến chi tiết, E vẫn dùng cho tương tác thông thường khi rảnh tay.

## v22 · Ổ điện phụ và thao tác cắm dây

- Nhấn **H → Mua và gắn ổ điện**. Đi tới điểm màu cam ở mép bàn làm việc, tủ dụng cụ hoặc trụ cạnh tủ điện. Nhìn vào vòng cho đến khi chuyển xanh rồi nhấp trái. Mỗi vị trí nhận một ổ, tối đa ba ổ. Máy chỉ trừ $25 khi lắp xong. Q hủy miễn phí.
- Dùng **M → Cắm điện** hoặc **H → Ổ điện** khi máy chưa nối. Nếu trong kho có dây nguồn, game đưa bạn về góc nhìn thứ nhất với dây trên tay. Muốn chọn chính xác dây 2 m hoặc 12 m, dùng kho I hoặc nhặt dây trên sàn. Nhấn B để mua dây.
- Ngắm và nhấp lần lượt hai đầu theo thứ tự tùy ý. Có thể nhấp thêm điểm rẽ giữa hai đầu và nhấn Z để lùi một điểm. Khi sửa đường điện từ M, đầu PC vẫn cố định. Q bỏ chỉnh sửa. Vẫn dùng M để bố trí máy và đi Ethernet.
- Ổ phụ dùng chung giới hạn điện và cầu dao của Garage. Gắn thêm ổ không tăng công suất. Vị trí ổ và kết nối lưu cùng Garage hiện tại.

## v23 · Âm thanh Garage và Aurora OS
Nhấn Vào Garage để trình duyệt cho phép phát âm thanh. Đeo tai nghe, đi lại quanh máy đang bật rồi xoay người. Quạt thay đổi theo tải và nhiệt độ. Nhạc huấn luyện được ưu tiên khi có tác vụ AI đang chạy. Tạm dừng toàn bộ tác vụ để nghe nhạc Aurora ở Desktop hoặc nhạc Garage khi rời bàn.

Mở Bắt đầu → Cài đặt → Âm thanh. Kéo để chỉnh tổng, nhạc nền, hiệu ứng, môi trường và giao diện. Chọn 3D để đổi định vị trái/phải và khoảng cách, Tắt âm để tắt tất cả hoặc Mặc định để đặt lại. Cài đặt dùng garage.audio.v1, tách khỏi save và dùng chung cho các PC trên cùng trình duyệt và địa chỉ web.

107 tệp được biên tập từ 11 nguồn âm thanh gốc tạo bằng Sound. Xem src/Audio/library.ts và public/assets/audio. Game chỉ tải âm thanh cần dùng. Tối đa 12 hiệu ứng nhất thời và 8 máy gần nhất phát quạt hai lớp. Định vị bằng khoảng cách 3D và stereo, không mô phỏng tường cách âm.

Sau npm run build, dùng node audio-rules.mjs và node audio-decode.mjs. Để kiểm tra màn hình, chạy game tại localhost:3000 rồi chạy node audio-test.mjs với biến AURORA_SHOTS trỏ tới thư mục ảnh. Biến CHROMIUM chỉ tới trình duyệt nếu cần. Các bài thử dùng phiên trình duyệt riêng.
