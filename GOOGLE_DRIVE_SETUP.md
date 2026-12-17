# CART — Cấu hình nhập danh sách khách từ Google Drive

CART sử dụng Google Picker và quyền OAuth chỉ đọc để người dùng tự chọn một Google Sheets hoặc tệp CSV trong Drive.

## 1. Tạo cấu hình Google Cloud

1. Mở Google Cloud Console và tạo/chọn một project.
2. Enable **Google Picker API** và **Google Drive API**.
3. Configure OAuth consent screen. Thêm tài khoản thử nghiệm nếu ứng dụng đang ở chế độ Testing.
4. Tạo OAuth Client ID loại **Web application**. Thêm website origin vào Authorized JavaScript origins, ví dụ:
   - Local: `http://localhost:3000`
   - Production: domain CART thực tế.
5. Tạo API key và giới hạn key theo HTTP referrers (website domains); chỉ bật API cần thiết.
6. Lấy **Project number** trong phần Project information. Đây là App ID dùng cho Google Picker.

## 2. Khai báo biến môi trường

Tạo file `.env.local` ở thư mục gốc:

```env
NEXT_PUBLIC_GOOGLE_API_KEY=your_google_api_key
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your_oauth_web_client_id
NEXT_PUBLIC_GOOGLE_APP_ID=your_google_cloud_project_number
```

Không commit `.env.local` lên GitHub. Sau khi thêm/sửa biến môi trường, khởi động lại Next.js.

## 3. Định dạng danh sách khách

CART đọc Google Sheets hoặc CSV. Dòng đầu tiên là tên cột; cột tên khách là bắt buộc.

| Cột | Bắt buộc | Tên cột được nhận diện |
|---|---|---|
| Tên khách | Có | `Tên khách`, `Tên khách mời`, `Name`, `Full name`, `Guest` |
| Email | Không | `Email`, `Mail` |
| Điện thoại | Không | `Phone`, `Mobile`, `Số điện thoại`, `SĐT` |
| Nhóm | Không | `Group`, `Nhóm`, `Bàn` |
| Mã mẫu thiệp | Không | `Template`, `Mẫu thiệp`, `Template ID` |

Có thể để trống cột Mã mẫu thiệp. Khi đó CART gán mẫu đang mở trong trình chỉnh sửa. Nếu có mã hoặc tên mẫu hợp lệ, CART sẽ tự ghép mẫu đó.

## 4. Giới hạn hiện tại

- Google Drive chỉ được cấp scope `drive.readonly`; CART không sửa hoặc xóa tệp gốc.
- Tệp CSV/Google Sheets được đọc trong trình duyệt. Danh sách được giữ trong trạng thái trình chỉnh sửa và được đưa vào bản nháp local khi người dùng bấm Lưu.
- Bảng đối chiếu có mã khách nội bộ và mẫu thiệp được gán. Mã này chưa phải URL thiệp công khai.
- Xuất bản link cá nhân, đồng bộ nhiều thiết bị, trạng thái gửi/đã xem và RSVP tập trung cần backend, cơ sở dữ liệu và quy trình gửi thiệp riêng.
