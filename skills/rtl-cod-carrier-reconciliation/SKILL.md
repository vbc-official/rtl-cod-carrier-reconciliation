---
name: rtl-cod-carrier-reconciliation
description: >-
  Kích hoạt khi: Bán hàng online/đa kênh có sử dụng dịch vụ thu hộ COD qua nhiều đơn vị vận chuyển khác nhau. Thiết lập quy trình đối soát tự động và bán tự động giữa dữ liệu đơn hàng trên POS/OMS với bảng kê đối soát của các hãng vận chuyển (GHN, GHTK, ViettelPost, SPX, J&T) để phát hiện thất thoát COD, sai cước và đơn hoàn treo. Đầu ra: Mẫu file Excel/Power Query đối soát COD tự động 3 lớp (Trạng thái - COD - Cước phí).
---

# Đối soát tiền thu hộ COD và cước phí GHN, GHTK, ViettelPost, SPX

> **Nhóm chuyên môn:** Bán lẻ, POS, Kho vận & Chuỗi cung ứng | **Repository:** `vbc-official/rtl-cod-carrier-reconciliation`

## 1. Khi nào kích hoạt
- Bán hàng online/đa kênh có sử dụng dịch vụ thu hộ COD qua nhiều đơn vị vận chuyển khác nhau.
- Cuối tháng phát hiện tổng tiền COD thực nhận từ hãng vận chuyển bị hụt so với doanh thu đơn giao thành công trên phần mềm bán hàng.
- Cần kiểm tra các khoản phụ phí phát sinh (vượt cân, đổi địa chỉ, lưu kho, phí hoàn, bảo hiểm hàng hóa) bị tính sai.

## 2. Căn cứ pháp lý & Chuẩn nghiệp vụ
- Luật Kế toán 88/2015/QH13 về đối chiếu công nợ phải thu khách hàng/đối tác vận chuyển và chứng từ thanh toán hợp lệ.
- Hợp đồng dịch vụ chuyển phát và Phụ lục biểu cước, lịch đối soát chuyển tiền COD ký kết với các đơn vị vận chuyển (3PL).
- Nghị định 123/2020/NĐ-CP và Nghị định 70/2025/NĐ-CP về xuất hóa đơn dịch vụ vận chuyển và hạch toán doanh thu thực tế.

## 3. Dữ liệu đầu vào cần thu thập
| Thông tin cần có | Mô tả & Yêu cầu cụ thể |
| :--- | :--- |
| **Dữ liệu đơn hàng nội bộ** | File xuất từ POS/OMS gồm: Mã đơn, Mã vận đơn, Ngày gửi, Trạng thái, Tiền thu hộ (COD), Trọng lượng khai báo. |
| **Bảng kê đối soát từ Hãng VC** | File Excel đối soát phiên chuyển tiền từ GHN, GHTK, VTP, SPX, J&T gồm: Mã vận đơn, COD thực thu, Cước chính, Phụ phí, Tiền chuyển khoản. |
| **Biểu cước hợp đồng** | Bảng giá cước theo nấc trọng lượng, vùng miền và chính sách miễn phí hoàn/bảo hiểm đã ký với từng hãng. |
| **Sao kê ngân hàng** | Dòng tiền thực tế đã về tài khoản ngân hàng của doanh nghiệp theo từng phiên đối soát. |

## 4. Quy trình thực hiện từng bước
### Bước 1: Chuẩn hóa dữ liệu và khớp mã vận đơn (Tracking Number)
  - Tải toàn bộ file bảng kê đối soát của các hãng vận chuyển trong kỳ và chuẩn hóa cột Mã vận đơn (loại bỏ khoảng trắng, ký tự thừa).
  - Dùng hàm VLOOKUP/XLOOKUP hoặc Power Query ghép nối dữ liệu nội bộ với bảng kê hãng VC lấy Mã vận đơn làm khóa chính (Primary Key).

### Bước 2: Đối soát 3 lớp: Trạng thái - Tiền COD - Cước phí
  - Lớp 1 (Trạng thái): Kiểm tra các đơn quá 15-20 ngày vẫn ở trạng thái 'Đang giao' hoặc 'Đang hoàn' (đơn treo/mất hàng).
  - Lớp 2 (Tiền COD): So sánh COD dự kiến trên POS với COD thực thu trên bảng kê; phát hiện đơn giao thành công nhưng COD = 0 hoặc bị thu thiếu.
  - Lớp 3 (Cước phí): So sánh cước thực thu với biểu cước hợp đồng, lọc ra các đơn bị phạt 'vượt cân nặng' hoặc phụ phí bất thường.

### Bước 3: Đối chiếu hàng hoàn vật lý và cước hoàn
  - Đối chiếu danh sách đơn báo 'Đã trả hàng cho shop' trên hệ thống hãng VC với Biên bản nhận hàng hoàn thực tế tại kho.
  - Kiểm tra điều kiện miễn phí hoàn (nếu có trong hợp đồng) để tránh bị trừ nhầm cước chiều về.

### Bước 4: Lập danh sách khiếu nại (Dispute) gửi bưu cục/AM
  - Tổng hợp các đơn sai lệch kèm bằng chứng (video đóng gói đối với khiếu nại vượt cân/mất hàng, ảnh chụp đơn hàng) gửi ticket khiếu nại trong thời hạn hợp đồng.
  - Theo dõi mã ticket cho đến khi hãng vận chuyển cấn trừ tiền vào phiên đối soát kế tiếp hoặc đền bù.

### Bước 5: Khớp sao kê ngân hàng và hạch toán kế toán
  - Kiểm tra tổng số tiền thực nhận trên bảng kê khớp 100% với giao dịch báo Có trên sao kê ngân hàng.
  - Hạch toán doanh thu, chi phí vận chuyển và công nợ COD còn phải thu (những đơn đã giao nhưng chưa đến kỳ thanh toán) vào sổ sách.

## 5. Công thức & Quy tắc kiểm soát
- Công thức kiểm tra tiền về thực tế: Tiền chuyển khoản thực nhận = Tổng COD thực thu - Tổng Cước vận chuyển - Phụ phí (vượt cân, hoàn, bảo hiểm) + Tiền đền bù (nếu có) - Phí chuyển khoản (nếu có).
- Chênh lệch cần kiểm tra: Delta_COD = COD_POS - COD_HangVC (phải bằng 0 với đơn giao thành công; nếu > 0 phải kiểm tra hủy đơn/giảm giá giữa chừng hay lỗi hệ thống).
- Quy tắc đối soát công nợ mở: Mọi mã vận đơn đã bàn giao cho bưu tá bắt buộc phải kết thúc ở một trong 3 trạng thái cuối: Đã đối soát tiền về, Đã nhận lại hàng hoàn nguyên vẹn, hoặc Đã lập hồ sơ đền bù.

## 6. Lỗi thường gặp & Checklist nghiệm thu
### Lỗi thực tế cần tránh
- [!] Tin tưởng hoàn toàn vào bảng kê của hãng vận chuyển, chỉ kiểm tra tổng tiền về mà không đối soát chi tiết từng mã vận đơn.
- [!] Bỏ sót các đơn hàng 'treo' ở trạng thái đang giao/đang hoàn quá 30 ngày cho đến khi quá thời hiệu khiếu nại đền bù của hãng vận chuyển.
- [!] Không tách riêng phí vượt cân do nhân viên kho nhập sai trọng lượng lúc tạo đơn với lỗi cân sai của bưu cục.

### Checklist đầu ra bắt buộc
- [ ] Mẫu file Excel/Power Query đối soát COD tự động 3 lớp (Trạng thái - COD - Cước phí).
- [ ] Danh sách đơn hàng sai lệch, vượt cân, mất hàng kèm hồ sơ khiếu nại gửi đối tác vận chuyển.
- [ ] Bảng theo dõi tuổi nợ đơn COD chưa thanh toán và đơn đang hoàn chưa về kho.
- [ ] Báo cáo tổng hợp đối soát COD khớp sao kê ngân hàng cuối kỳ phục vụ kế toán.
