/**
 * Nhiệm vụ: Kiểm tra tính hợp lệ dữ liệu cho Họ tên, Email, Số điện thoại Việt Nam
 * và Mật khẩu, đồng thời phối hợp cập nhật thanh đo độ mạnh mật khẩu.
 * Phụ thuộc: js/config.js, js/password-meter.js (khi kiểm tra mật khẩu).
 */
(function () {
  'use strict';

  window.FormKit = window.FormKit || {};

  /**
   * Kiểm tra Họ và tên:
   * - Chuẩn hóa khoảng trắng thừa ở hai đầu khi kiểm tra độ dài (2 - 50 ký tự)
   * - Hỗ trợ đầy đủ chữ cái tiếng Việt có dấu (Unicode \p{L}) và khoảng trắng
   * - Không cho phép số hoặc ký tự đặc biệt
   */
  function validateFullName(rawValue, domRefs) {
    const { defaultHints } = window.FormKit.config;
    const trimmed = rawValue.trim();
    domRefs.nameCharCount.textContent = `${rawValue.length} / 50 ký tự`;

    if (rawValue.length === 0) {
      return { status: 'neutral', message: defaultHints.fullName };
    }
    if (trimmed.length < 2) {
      return { status: 'invalid', message: 'Họ và tên phải có ít nhất 2 ký tự chữ cái.' };
    }
    if (trimmed.length > 50) {
      return { status: 'invalid', message: 'Họ và tên không được vượt quá 50 ký tự.' };
    }
    // Regex hỗ trợ chữ cái Unicode (bao gồm toàn bộ tiếng Việt có dấu) và dấu cách
    const vietnameseNameRegex = /^[\p{L}]+(?:\s+[\p{L}]+)*$/u;
    if (!vietnameseNameRegex.test(trimmed)) {
      return {
        status: 'invalid',
        message: 'Họ và tên chỉ được chứa chữ cái và khoảng trắng (không chứa số/ký tự đặc biệt).'
      };
    }
    return { status: 'valid', message: 'Họ và tên hợp lệ.' };
  }

  /**
   * Kiểm tra Email chuẩn RFC 5322/5822 thực tiễn
   */
  function validateEmail(rawValue) {
    const { defaultHints } = window.FormKit.config;
    const value = rawValue.trim();
    if (value.length === 0) {
      return { status: 'neutral', message: defaultHints.email };
    }
    if (!value.includes('@')) {
      return { status: 'invalid', message: 'Email thiếu ký tự "@". Gõ "@" để chọn nhanh tên miền gợi ý.' };
    }
    const parts = value.split('@');
    if (parts.length !== 2 || !parts[0]) {
      return { status: 'invalid', message: 'Tên người dùng trước dấu "@" chưa hợp lệ.' };
    }
    if (!parts[1] || !parts[1].includes('.')) {
      return { status: 'invalid', message: 'Tên miền sau "@" cần có dấu chấm (ví dụ: gmail.com).' };
    }
    const rfcEmailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
    if (!rfcEmailRegex.test(value)) {
      return { status: 'invalid', message: 'Định dạng Email chưa đúng chuẩn (ví dụ: tenban@gmail.com).' };
    }
    return { status: 'valid', message: 'Địa chỉ Email đúng định dạng.' };
  }

  /**
   * Kiểm tra Số điện thoại chuẩn Việt Nam:
   * - Đúng 10 chữ số
   * - Bắt đầu bằng đầu số hợp lệ: 03, 05, 07, 08, 09
   */
  function validatePhone(rawValue, domRefs) {
    const { VN_CARRIERS, defaultHints } = window.FormKit.config;
    const { carrierBadge } = domRefs;
    const value = rawValue.trim();

    if (value.length === 0) {
      carrierBadge.textContent = 'Đầu số: 03, 05, 07, 08, 09';
      carrierBadge.className = 'text-xs font-medium text-slate-400';
      return { status: 'neutral', message: defaultHints.phone };
    }
    if (/[^0-9]/.test(value)) {
      carrierBadge.textContent = 'Chỉ nhập chữ số';
      carrierBadge.className = 'text-xs font-medium text-rose-600';
      return { status: 'invalid', message: 'Số điện thoại chỉ được chứa các chữ số từ 0 đến 9.' };
    }

    const prefix = value.slice(0, 2);
    if (value.length >= 2 && VN_CARRIERS[prefix]) {
      carrierBadge.textContent = `Nhà mạng: ${VN_CARRIERS[prefix]}`;
      carrierBadge.className = 'text-xs font-medium text-blue-600';
    } else if (value.length >= 2) {
      carrierBadge.textContent = 'Đầu số không hợp lệ';
      carrierBadge.className = 'text-xs font-medium text-rose-600';
    }

    if (!/^(03|05|07|08|09)/.test(value)) {
      return {
        status: 'invalid',
        message: 'Số điện thoại Việt Nam phải bắt đầu bằng đầu số 03, 05, 07, 08 hoặc 09.'
      };
    }
    if (value.length < 10) {
      return {
        status: 'invalid',
        message: `Còn thiếu ${10 - value.length} chữ số (hiện tại ${value.length}/10 số).`
      };
    }
    if (value.length > 10) {
      return { status: 'invalid', message: 'Số điện thoại không được vượt quá 10 chữ số.' };
    }
    return { status: 'valid', message: `Số điện thoại hợp lệ (${VN_CARRIERS[prefix]}).` };
  }

  /**
   * Kiểm tra Mật khẩu & cập nhật Password Strength Meter + Checklist
   */
  function validatePassword(rawValue, domRefs) {
    const { defaultHints } = window.FormKit.config;
    const { evaluatePasswordRules } = window.FormKit.passwordMeter;

    const rules = {
      length: rawValue.length >= 8,
      lengthStrong: rawValue.length >= 12,
      lower: /[a-z]/.test(rawValue),
      upper: /[A-Z]/.test(rawValue),
      number: /[0-9]/.test(rawValue),
      special: /[^A-Za-z0-9]/.test(rawValue)
    };

    evaluatePasswordRules(rawValue, rules, domRefs);

    if (rawValue.length === 0) {
      return { status: 'neutral', message: defaultHints.password };
    }

    // Kiểm tra điều kiện bắt buộc theo đặc tả: >= 8 ký tự, chữ hoa, chữ thường, chữ số
    const missing = [];
    if (!rules.length) missing.push('tối thiểu 8 ký tự');
    if (!rules.lower) missing.push('chữ thường (a-z)');
    if (!rules.upper) missing.push('chữ hoa (A-Z)');
    if (!rules.number) missing.push('chữ số (0-9)');

    if (missing.length > 0) {
      return {
        status: 'invalid',
        message: `Mật khẩu còn thiếu: ${missing.join(', ')}.`
      };
    }

    return {
      status: 'valid',
      message: rules.special
        ? 'Mật khẩu đạt chuẩn an toàn cao!'
        : 'Mật khẩu hợp lệ (có thể thêm ký tự đặc biệt để đạt mức Rất mạnh).'
    };
  }

  window.FormKit.validators = {
    validateFullName,
    validateEmail,
    validatePhone,
    validatePassword
  };
})();