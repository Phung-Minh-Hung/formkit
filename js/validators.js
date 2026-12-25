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

  function validatePhoneVN(rawValue, domRefs) {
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

  // Khi gõ số có dấu +, tự chuyển ô chọn quốc gia theo mã vùng (nếu khác mã vùng đang chọn)
  function syncCountryFromPlus(value, select) {
    const lib = window.libphonenumber;
    if (!select) return;
    const parsed = lib.parsePhoneNumberFromString(value);
    if (!parsed || !parsed.country || parsed.country === select.value) return;
    if (lib.getCountryCallingCode(select.value) === parsed.countryCallingCode) return; // cùng mã vùng thì giữ nguyên
    window.FormKit.phoneCountry.setCountry(select, parsed.country);
  }

  function describeLengthProblem(problem, countryName) {
    switch (problem) {
      case 'TOO_SHORT': return 'Số điện thoại còn thiếu chữ số.';
      case 'TOO_LONG': return 'Số điện thoại dài hơn mức cho phép.';
      case 'INVALID_COUNTRY': return 'Hãy chọn quốc gia hoặc gõ mã vùng bắt đầu bằng +.';
      case 'NOT_A_NUMBER': return 'Số điện thoại chưa đúng định dạng.';
      case 'INVALID_LENGTH': return `Độ dài số chưa đúng với quy tắc của ${countryName}.`;
      default: return `Số này không thuộc dải số điện thoại hợp lệ của ${countryName}.`;
    }
  }

  /**
   * Kiểm tra số điện thoại quốc tế theo quốc gia đang chọn (hoặc mã vùng + người dùng gõ).
   * Số Việt Nam vẫn hiện tên nhà mạng. Nếu thiếu thư viện thì quay về quy tắc Việt Nam cũ.
   */
  function validatePhone(rawValue, domRefs) {
    const lib = window.libphonenumber;
    if (!lib) return validatePhoneVN(rawValue, domRefs);

    const config = window.FormKit.config;
    const names = window.FormKit.phoneCountry;
    const select = domRefs.countrySelect;
    const badge = domRefs.carrierBadge;
    const value = rawValue.trim();

    if (!value) {
      badge.textContent = config.PHONE_BADGE_DEFAULT;
      return { status: 'neutral', message: config.defaultHints.phone };
    }
    if (value === '+') {
      badge.textContent = config.PHONE_BADGE_DEFAULT;
      return { status: 'invalid', message: 'Nhập mã vùng sau dấu +, ví dụ +84.' };
    }
    if (!/^\+?[\d\s().-]+$/.test(value)) {
      badge.textContent = 'Chỉ nhập chữ số';
      return {
        status: 'invalid',
        message: 'Số điện thoại chỉ gồm chữ số (có thể có dấu + ở đầu, khoảng trắng, dấu chấm, gạch nối).'
      };
    }

    const international = value.startsWith('+');
    if (international) syncCountryFromPlus(value, select);
    const country = select ? select.value : config.DEFAULT_COUNTRY;
    const countryName = names.nameOf(country);
    const parsed = lib.parsePhoneNumberFromString(value, international ? undefined : country);

    // Dòng phụ bên dưới ô nhập: nhà mạng (Việt Nam) hoặc tên quốc gia
    let parsedCountry = parsed && parsed.country ? parsed.country : country;
    // Cùng mã vùng với quốc gia đang chọn (ví dụ Anh/Guernsey cùng +44) thì giữ tên quốc gia đã chọn
    if (parsed && select && lib.getCountryCallingCode(select.value) === parsed.countryCallingCode) {
      parsedCountry = select.value;
    }
    if (parsedCountry === 'VN' && parsed) {
      const national = parsed.nationalNumber;
      const prefix = national.startsWith('0') ? national.slice(0, 2) : `0${national.slice(0, 1)}`;
      const carrier = config.VN_CARRIERS[prefix];
      badge.textContent = carrier ? `Nhà mạng: ${carrier}` : 'Đầu số không hợp lệ';
    } else {
      const shownName = names.nameOf(parsedCountry);
      badge.textContent = `Quốc gia: ${shownName} (+${names.callingCodeOf(parsedCountry)})`;
    }

    if (parsed && parsed.isValid() && config.MOBILE_ONLY) {
      const type = parsed.getType(); // undefined nếu thư viện không phân biệt được loại số
      if (type && type !== 'MOBILE' && type !== 'FIXED_LINE_OR_MOBILE') {
        return {
          status: 'invalid',
          message: `Đây không phải số di động của ${countryName}. Hãy nhập số di động để nhận mã OTP.`
        };
      }
    }
    if (parsed && parsed.isValid()) {
      return { status: 'valid', message: `Số điện thoại hợp lệ (${parsed.formatInternational()}).` };
    }

    if (international && !parsed) {
      return { status: 'invalid', message: 'Nhập mã vùng và số điện thoại, ví dụ +84 912 345 678.' };
    }
    const problem = lib.validatePhoneNumberLength(value, international ? undefined : country);
    return { status: 'invalid', message: describeLengthProblem(problem, countryName) };
  }

  // Số ở dạng chuẩn quốc tế E.164 (ví dụ +84912345678); trả về chuỗi rỗng nếu chưa hợp lệ
  function normalizePhone(rawValue, domRefs) {
    const lib = window.libphonenumber;
    const value = rawValue.trim();
    if (!lib || !value) return '';
    const select = domRefs.countrySelect;
    const parsed = lib.parsePhoneNumberFromString(
      value,
      value.startsWith('+') ? undefined : (select ? select.value : window.FormKit.config.DEFAULT_COUNTRY)
    );
    return parsed && parsed.isValid() ? parsed.number : '';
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
    normalizePhone,
    validatePassword
  };
})();