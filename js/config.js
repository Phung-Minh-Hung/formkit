/**
 * Nhiệm vụ: Khai báo hằng số cấu hình dùng chung (key LocalStorage, tên miền email,
 * đầu số nhà mạng Việt Nam, gợi ý mặc định) và khởi tạo namespace window.FormKit.
 * Phụ thuộc: Không phụ thuộc file JS khác (nạp đầu tiên).
 */
(function () {
  'use strict';

  window.FormKit = window.FormKit || {};

  // 1. CẤU HÌNH HẰNG SỐ & DANH SÁCH TÊN MIỀN EMAIL
  const STORAGE_KEY = 'formkitcn_smart_draft_v1';
  const EMAIL_DOMAINS = [
    { domain: 'gmail.com', tag: 'Phổ biến' },
    { domain: 'outlook.com', tag: 'Microsoft' },
    { domain: 'yahoo.com', tag: 'Yahoo' },
    { domain: 'icloud.com', tag: 'Apple' },
    { domain: 'vnu.edu.vn', tag: 'ĐHQGHN' },
    { domain: 'fpt.edu.vn', tag: 'ĐH FPT' },
    { domain: 'hust.edu.vn', tag: 'ĐH Bách Khoa' }
  ];

  // Đầu số di động Việt Nam hợp lệ theo quy định
  const VN_CARRIERS = {
    '03': 'Viettel',
    '05': 'Vietnamobile / Gmobile',
    '07': 'MobiFone',
    '08': 'VinaPhone',
    '09': 'Viettel / MobiFone / VinaPhone'
  };

  // Quốc gia mặc định của ô số điện thoại (mã ISO 3166-1 alpha-2)
  const DEFAULT_COUNTRY = 'VN';
  // true: chỉ nhận số di động (vì OTP gửi qua SMS); false: nhận mọi loại số hợp lệ
  const MOBILE_ONLY = true;
  const PHONE_BADGE_DEFAULT = 'Chọn quốc gia hoặc gõ số quốc tế bắt đầu bằng +';

  const defaultHints = {
    fullName: 'Nhập 2–50 ký tự chữ cái tiếng Việt, không chứa số hoặc ký tự đặc biệt.',
    email: 'Hỗ trợ gợi ý 7 tên miền phổ biến (Gmail, Outlook, Yahoo, iCloud, VNU, FPT, HUST).',
    phone: 'Chọn quốc gia rồi nhập số, hoặc gõ số quốc tế bắt đầu bằng + (ví dụ +84 912 345 678).',
    password: 'Yêu cầu tối thiểu 8 ký tự gồm chữ hoa, chữ thường và chữ số.'
  };

  window.FormKit.config = {
    STORAGE_KEY,
    EMAIL_DOMAINS,
    VN_CARRIERS,
    DEFAULT_COUNTRY,
    MOBILE_ONLY,
    PHONE_BADGE_DEFAULT,
    defaultHints
  };
})();