/**
 * Nhiệm vụ: Tạo danh sách quốc gia (tên tiếng Việt + mã vùng) cho ô chọn quốc gia
 * của số điện thoại, dựa trên thư viện libphonenumber-js (js/libphonenumber-max.js).
 * Phụ thuộc: js/config.js, js/libphonenumber-max.js (nếu thiếu thì ô chọn chỉ có Việt Nam).
 */
(function () {
  'use strict';

  window.FormKit = window.FormKit || {};

  const DEFAULT_COUNTRY = (window.FormKit.config && window.FormKit.config.DEFAULT_COUNTRY) || 'VN';
  let regionNames = null;

  try {
    regionNames = new Intl.DisplayNames(['vi'], { type: 'region' });
  } catch (error) {
    regionNames = null; // trình duyệt cũ: dùng mã quốc gia thay cho tên
  }

  // Tên quốc gia bằng tiếng Việt (nếu không có thì trả về mã ISO)
  function nameOf(code) {
    if (!regionNames) return code;
    try {
      return regionNames.of(code) || code;
    } catch (error) {
      return code;
    }
  }

  function callingCodeOf(code) {
    try {
      return window.libphonenumber.getCountryCallingCode(code);
    } catch (error) {
      return '';
    }
  }

  // Đổ danh sách quốc gia vào thẻ <select>; Việt Nam luôn đứng đầu
  function init(selectEl) {
    if (!selectEl) return;
    const lib = window.libphonenumber;
    const codes = lib && lib.getCountries ? lib.getCountries() : [DEFAULT_COUNTRY];

    const items = codes
      .map((code) => ({ code, name: nameOf(code), calling: callingCodeOf(code) }))
      .sort((a, b) => {
        if (a.code === DEFAULT_COUNTRY) return -1;
        if (b.code === DEFAULT_COUNTRY) return 1;
        return a.name.localeCompare(b.name, 'vi');
      });

    const fragment = document.createDocumentFragment();
    items.forEach((item) => {
      const option = document.createElement('option');
      option.value = item.code;
      option.textContent = item.calling ? `${item.name} (+${item.calling})` : item.name;
      fragment.appendChild(option);
    });
    selectEl.innerHTML = '';
    selectEl.appendChild(fragment);
    selectEl.value = DEFAULT_COUNTRY;
  }

  // Chọn quốc gia theo mã ISO nếu mã đó có trong danh sách
  function setCountry(selectEl, code) {
    if (!selectEl || typeof code !== 'string') return false;
    if (!selectEl.querySelector(`option[value="${code}"]`)) return false;
    selectEl.value = code;
    return true;
  }

  window.FormKit.phoneCountry = { init, setCountry, nameOf, callingCodeOf };
})();