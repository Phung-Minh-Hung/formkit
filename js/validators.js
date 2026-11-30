(function () {
  'use strict';

  window.FormKit = window.FormKit || {};

  function validateFullName(rawValue, domRefs) {
    const value = rawValue.trim();
    domRefs.nameCharCount.textContent = `${rawValue.length} / 50 ký tự`;

    if (!value) {
      return { status: 'neutral', message: window.FormKit.config.defaultHints.fullName };
    }
    if (value.length < 2 || value.length > 50) {
      return { status: 'invalid', message: 'Họ và tên cần có từ 2 đến 50 ký tự.' };
    }
    if (!/^[\p{L}]+(?:\s+[\p{L}]+)*$/u.test(value)) {
      return { status: 'invalid', message: 'Chỉ dùng chữ cái và khoảng trắng.' };
    }
    return { status: 'valid', message: 'Họ và tên hợp lệ.' };
  }

  function validateEmail(rawValue) {
    const value = rawValue.trim();
    if (!value) {
      return { status: 'neutral', message: window.FormKit.config.defaultHints.email };
    }
    if (!/^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/.test(value)) {
      return { status: 'invalid', message: 'Email chưa đúng định dạng, ví dụ ten@gmail.com.' };
    }
    return { status: 'valid', message: 'Địa chỉ email hợp lệ.' };
  }

  function validatePhone(rawValue, domRefs) {
    const value = rawValue.trim();
    const carriers = window.FormKit.config.VN_CARRIERS;

    if (!value) {
      domRefs.carrierBadge.textContent = 'Đầu số: 03, 05, 07, 08, 09';
      return { status: 'neutral', message: window.FormKit.config.defaultHints.phone };
    }
    if (!/^\d+$/.test(value)) {
      domRefs.carrierBadge.textContent = 'Chỉ nhập chữ số';
      return { status: 'invalid', message: 'Số điện thoại chỉ được chứa chữ số.' };
    }
    const prefix = value.slice(0, 2);
    domRefs.carrierBadge.textContent = carriers[prefix] ? `Nhà mạng: ${carriers[prefix]}` : 'Đầu số không hợp lệ';
    if (value.length !== 10 || !carriers[prefix]) {
      return { status: 'invalid', message: 'Nhập đúng 10 chữ số, bắt đầu bằng 03, 05, 07, 08 hoặc 09.' };
    }
    return { status: 'valid', message: 'Số điện thoại hợp lệ.' };
  }

  function validatePassword(rawValue, domRefs) {
    const rules = {
      length: rawValue.length >= 8,
      lengthStrong: rawValue.length >= 12,
      lower: /[a-z]/.test(rawValue),
      upper: /[A-Z]/.test(rawValue),
      number: /\d/.test(rawValue),
      special: /[^A-Za-z0-9]/.test(rawValue)
    };
    window.FormKit.passwordMeter.evaluatePasswordRules(rawValue, rules, domRefs);

    if (!rawValue) {
      return { status: 'neutral', message: window.FormKit.config.defaultHints.password };
    }
    if (!rules.length || !rules.lower || !rules.upper || !rules.number) {
      return { status: 'invalid', message: 'Cần ít nhất 8 ký tự, gồm chữ hoa, chữ thường và chữ số.' };
    }
    return { status: 'valid', message: 'Mật khẩu hợp lệ.' };
  }

  window.FormKit.validators = {
    validateFullName,
    validateEmail,
    validatePhone,
    validatePassword
  };
})();
