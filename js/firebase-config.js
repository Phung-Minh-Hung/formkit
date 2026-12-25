/**
 * Nhiệm vụ: Cấu hình Firebase để gửi SMS OTP thật cho số điện thoại.
 * enabled = false -> xác thực SĐT chạy mô phỏng (mã hiện ở khung "Mã demo")
 * enabled = true  -> Firebase gửi SMS và kiểm tra mã (cần điền 4 giá trị bên dưới)
 * Lấy giá trị ở: Firebase Console > Project settings > Your apps > Web app > Config.
 * apiKey của Firebase Web không phải khóa bí mật, nhưng KHÔNG dán khóa dịch vụ (service account) vào đây.
 */
(function () {
  'use strict';
  window.FormKit = window.FormKit || {};

  window.FormKit.firebaseConfig = {
    enabled: true,
    apiKey: 'AIzaSyDA4CLEUZjpUmaTtajmp2-m1Fc9FigVswI',
    authDomain: 'formbasic-d732b.firebaseapp.com',
    projectId: 'formbasic-d732b',
    appId: '1:852335101470:web:46dcdd5689298fcc72100f'
  };
})();