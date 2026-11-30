# FormKit – Smart Form & Real-time Visual Feedback

Đồ án môn Tương tác người – máy (HCI). Form đăng ký tài khoản kiểm tra dữ liệu ngay khi người dùng gõ và phản hồi bằng màu sắc, biểu tượng, thông báo.

## Tính năng
- Kiểm tra khi gõ: Họ tên, Email, Số điện thoại, Mật khẩu.
- Viền xanh + icon tích khi đúng; viền đỏ + icon cảnh báo + dòng lỗi cụ thể khi sai.
- Gợi ý đuôi email (gmail.com, outlook.com, yahoo.com, hotmail.com, icloud.com, live.com).
- Thanh đo độ mạnh mật khẩu và checklist quy tắc.
- Tự động lưu nháp vào LocalStorage (không lưu mật khẩu).
- Hiển thị thời gian phản hồi (ms) để làm số liệu báo cáo.

## Cách chạy
Bấm đúp `index.html` (Chrome, Edge, Firefox). Không cần cài đặt gì.

## Cấu trúc thư mục
```
formkit/
├── index.html
├── css/   variables, base, form, feedback, password-meter, suggestions, responsive
├── js/    config, validators, storage, password-meter, email-suggest, ui-feedback, form, main
├── assets/
└── docs/  test-cases.md, screenshots/
```
Thứ tự nạp JavaScript: `config.js` → `validators.js` → `password-meter.js` → `main.js`. Form dùng script thường, không dùng ES modules để vẫn chạy được khi mở trực tiếp bằng `file://`.

## Quy tắc kiểm tra
| Ô | Quy tắc |
|---|---|
| Họ và tên | 2–50 ký tự, chỉ chữ cái và khoảng trắng (có dấu tiếng Việt) |
| Email | Đúng định dạng email (RFC 5322 rút gọn) |
| Số điện thoại | 10 chữ số, đầu số 03, 05, 07, 08, 09 |
| Mật khẩu | Từ 8 ký tự, có chữ hoa, chữ thường, chữ số (ký tự đặc biệt tùy chọn, tăng độ mạnh) |

## Phân công
| Thành viên | MSSV | Phụ trách | Thư mục |
|---|---|---|---|
| Phạm Văn Quang | 23110342 | Giao diện | `css/`, `index.html` |
| Phùng Minh Hưng | 23110331 | Chức năng | `js/` |
| Phạm Minh Đức | 23110159 | Báo cáo, kiểm thử | `docs/` |
