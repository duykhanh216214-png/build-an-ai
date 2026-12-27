# Kiểm kê hình ảnh trước khi thay thế · BUILD AN AI v9

Đối chiếu bản v9 từ Sites, các ảnh ở Graphics, ảnh chụp từ Chromium và luồng hiển thị trong src. Bản đối chiếu dùng máy AM5, RTX 4070, Glacier 240, hai thanh RAM 16 GB, máy đã vào Aurora OS. Các ảnh Shop và Inventory thuộc cùng phòng, vì hai khu vực này hiện là giao diện mở bằng B và I.

| Khu vực | Dấu hiệu cần sửa trong v9 | Phương án |
| --- | --- | --- |
| Phòng | Tường phẳng màu kem, trần trống, dầm hộp, gạch sàn nhiễu đồng đều | Thay kiến trúc, dầm chữ I, giằng, đường ống, tường gạch nhà máy, chân tường thép, sàn bê tông PBR |
| Nguồn sáng | Ô cửa chỉ có các chấm mờ, không phản xạ, nguồn sáng đều | Sân ngoài, kính chia ô, cảnh có chiều sâu, phản xạ môi trường, phân vùng ánh sáng trần và đèn thao tác |
| Cửa và điện | Cửa chỉ có mảng màu và khe chữ nhật | Cửa kỹ thuật có khóa, kính, ngưỡng và bản lề, cửa cuốn có ray, gân, hộp mô-tơ và bộ điều khiển |
| Bàn | Thiếu chân khung, ngăn dụng cụ, thảm thiếu phân vùng | Bàn gỗ thật trên khung kim loại có gia cường, khay, bản vẽ, dây đi gọn |
| Ghế và cây | Lưng ghế đặc, bánh xe hình cầu, lá hình ellipsoid | Lưng lưới cong, lưng đỡ, đệm, bánh đôi, lá uốn cong và chậu có gờ |
| Dụng cụ | Cờ lê như que tròn, đồ trên bàn và đèn ít chi tiết | Kìm, cờ lê, đầu vặn, đồng hồ đo, giá kim loại, đèn khớp nối, máy hàn, ốc và dây |
| Thiết bị | Phím đều nhau, chuột hình bầu dục, màn hình khối đen | Phím có kích thước, ký tự và viền sáng, chuột từng mảnh, màn hình có viền, chân và đèn báo |
| Kho | Kệ và thùng lặp lại, thiếu bao bì và dấu hiệu nhận hàng | Kệ lắp ghép, khung đột lỗ, nhãn vị trí, hộp bán lẻ, băng dính, giấy sóng và nhãn vận đơn |
| Máy tính | Khung trắng và đèn đơn sắc, dây mảnh, studio nền trống | Giữ cả 19 mẫu, hoàn thiện RGB, bó dây và vật liệu, nâng cấp bàn lắp và trình xem |
| Cửa hàng và kho | SVG khác mô hình khi mua, bảng trống, kho và cửa hàng giống nhau | Ảnh dựng từ mô hình, phân cấp giá và tồn kho, sửa giỏ hàng và danh sách |
| HUD và menu | Bốn thẻ rời ở trên, hướng dẫn dày, menu tạm dừng ít tùy chọn | Nhóm điều khiển, chỉ dẫn ngữ cảnh, cài đặt hiển thị thực |
| Monitor | Hộp chữ trên các trang BIOS, Aurora OS, AI Core, đồ thị ít thông tin | Cải thiện bố cục, chữ, biểu tượng, tiến độ và biểu đồ từ dữ liệu thật |

Giữ nguyên layout.ts, vật lý, các điểm tương tác, vị trí màn hình, mã linh kiện, quy tắc lắp, dữ liệu bản lưu, công thức và thời gian AI. Không mở thêm phòng hay cơ chế kinh tế.
