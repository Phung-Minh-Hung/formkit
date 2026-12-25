/**
 * Kết nối form, kiểm tra dữ liệu trực tiếp, gợi ý email và lưu bản nháp.
 */
(function () {
  'use strict';

  const form = document.getElementById('form');
  const inputs = {
    fullName: document.getElementById('name'),
    email: document.getElementById('email'),
    phone: document.getElementById('phone'),
    password: document.getElementById('pw')
  };
  const fields = {
    fullName: inputs.fullName.closest('.field'),
    email: inputs.email.closest('.field'),
    phone: inputs.phone.closest('.field'),
    password: inputs.password.closest('.field')
  };
  const messages = {
    fullName: document.getElementById('name-msg'),
    email: document.getElementById('email-msg'),
    phone: document.getElementById('phone-msg'),
    password: document.getElementById('pw-msg')
  };
  const domRefs = {
    emailSuggestionsBox: document.getElementById('sugg'),
    nameCharCount: document.getElementById('nameCharCount'),
    carrierBadge: document.getElementById('carrierBadge'),
    countrySelect: document.getElementById('country'),
    meter: document.getElementById('meter'),
    mlabel: document.getElementById('mlabel'),
    passwordChecklist: document.getElementById('rules')
  };
  const state = {
    valid: { fullName: false, email: false, phone: false, password: false },
    hadError: { fullName: false, email: false, phone: false, password: false },
    currentSuggestions: [],
    activeSuggestionIndex: -1
  };
  const storageKey = window.FormKit.config.STORAGE_KEY;
  const banner = document.getElementById('restored');
  const savedText = document.getElementById('saved');
  const progressText = document.getElementById('count');
  const progressBar = document.getElementById('barfill');
  const done = document.getElementById('done');
  const emailSuggestions = domRefs.emailSuggestionsBox;
  const DEFAULT_COUNTRY = window.FormKit.config.DEFAULT_COUNTRY;
  if (window.FormKit.phoneCountry) window.FormKit.phoneCountry.init(domRefs.countrySelect);
  let firstInputAt = null;
  let lastLatency = 0;

  function updateProgress() {
    const validCount = Object.values(state.valid).filter(Boolean).length;
    progressText.textContent = `${validCount}/4 mục hợp lệ`;
    progressBar.style.width = `${validCount * 25}%`;
  }

  function validateField(key) {
    const startedAt = performance.now();
    const value = inputs[key].value;
    const validators = window.FormKit.validators;
    let result;

    if (key === 'fullName') result = validators.validateFullName(value, domRefs);
    if (key === 'email') result = validators.validateEmail(value);
    if (key === 'phone') result = validators.validatePhone(value, domRefs);
    if (key === 'password') result = validators.validatePassword(value, domRefs);

    fields[key].classList.remove('is-valid', 'is-invalid');
    if (result.status === 'valid') {
      fields[key].classList.add('is-valid');
      messages[key].textContent = `✓ ${result.message}`;
      state.valid[key] = true;
      state.hadError[key] = false;
    } else if (result.status === 'invalid') {
      fields[key].classList.add('is-invalid');
      messages[key].textContent = `! ${result.message}`;
      state.valid[key] = false;
      state.hadError[key] = true;
    } else {
      messages[key].textContent = result.message;
      state.valid[key] = false;
      state.hadError[key] = false;
    }

    lastLatency = Math.max(0.1, +(performance.now() - startedAt).toFixed(2));
    updateProgress();
  }

  function saveDraft() {
    const draft = {
      fullName: inputs.fullName.value,
      email: inputs.email.value,
      phone: inputs.phone.value,
      country: domRefs.countrySelect.value,
      updatedAt: new Date().toLocaleTimeString('vi-VN')
    };

    try {
      if (!draft.fullName && !draft.email && !draft.phone) {
        localStorage.removeItem(storageKey);
        savedText.textContent = 'Bản nháp chưa lưu (mật khẩu không bao giờ được lưu)';
        return;
      }
      localStorage.setItem(storageKey, JSON.stringify(draft));
      savedText.textContent = `Đã lưu nháp lúc ${draft.updatedAt}`;
    } catch (error) {
      savedText.textContent = 'Không thể lưu nháp trong trình duyệt này';
      console.warn('Không thể lưu bản nháp:', error);
    }
  }

  function clearDraft() {
    if (window.FormKit.otp && window.FormKit.otp.reset) window.FormKit.otp.reset();
    try {
      localStorage.removeItem(storageKey);
    } catch (error) {
      console.warn('Không thể xóa bản nháp:', error);
    }
    domRefs.countrySelect.value = DEFAULT_COUNTRY;
    Object.keys(inputs).forEach((key) => {
      inputs[key].value = '';
      validateField(key);
    });
    hideEmailSuggestions();
    banner.classList.add('hidden');
    savedText.textContent = 'Bản nháp chưa lưu (mật khẩu không bao giờ được lưu)';
    inputs.fullName.focus();
  }

  function hideEmailSuggestions() {
    emailSuggestions.classList.add('hidden');
    emailSuggestions.innerHTML = '';
    emailSuggestions.setAttribute('aria-expanded', 'false');
    inputs.email.setAttribute('aria-expanded', 'false');
    state.currentSuggestions = [];
    state.activeSuggestionIndex = -1;
  }

  function renderEmailSuggestions() {
    emailSuggestions.innerHTML = '';
    state.currentSuggestions.forEach((suggestion, index) => {
      const item = document.createElement('li');
      item.className = `suggestion-item${index === state.activeSuggestionIndex ? ' active' : ''}`;
      item.dataset.index = String(index);
      item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', String(index === state.activeSuggestionIndex));
      item.textContent = suggestion.fullEmail;
      emailSuggestions.appendChild(item);
    });
    emailSuggestions.classList.toggle('hidden', state.currentSuggestions.length === 0);
    inputs.email.setAttribute('aria-expanded', String(state.currentSuggestions.length > 0));
  }

  function updateEmailSuggestions() {
    const value = inputs.email.value.trim();
    const atIndex = value.indexOf('@');
    if (atIndex <= 0) {
      hideEmailSuggestions();
      return;
    }

    const localPart = value.slice(0, atIndex);
    const typedDomain = value.slice(atIndex + 1).toLowerCase();
    state.currentSuggestions = window.FormKit.config.EMAIL_DOMAINS
      .filter((item) => item.domain.startsWith(typedDomain) && item.domain !== typedDomain)
      .map((item) => ({ fullEmail: `${localPart}@${item.domain}` }));
    state.activeSuggestionIndex = state.currentSuggestions.length ? 0 : -1;
    renderEmailSuggestions();
  }

  function selectEmailSuggestion(index) {
    const suggestion = state.currentSuggestions[index];
    if (!suggestion) return;
    inputs.email.value = suggestion.fullEmail;
    hideEmailSuggestions();
    validateField('email');
    saveDraft();
    inputs.email.focus();
  }

  Object.keys(inputs).forEach((key) => {
    inputs[key].addEventListener('input', () => {
      if (firstInputAt === null) firstInputAt = performance.now();
      validateField(key);
      if (key === 'email') updateEmailSuggestions();
      saveDraft();
      document.getElementById('lat').textContent = `Phản hồi: ${lastLatency} ms`;
    });
  });

  // Đổi quốc gia: kiểm tra lại số đang nhập
  domRefs.countrySelect.addEventListener('change', () => {
    if (firstInputAt === null) firstInputAt = performance.now();
    validateField('phone');
    saveDraft();
    inputs.phone.focus();
  });

  inputs.email.addEventListener('keydown', (event) => {
    if (emailSuggestions.classList.contains('hidden')) return;
    const count = state.currentSuggestions.length;
    if (!count) return;

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      state.activeSuggestionIndex = (state.activeSuggestionIndex + step + count) % count;
      renderEmailSuggestions();
    } else if (event.key === 'Enter' && state.activeSuggestionIndex >= 0) {
      event.preventDefault();
      selectEmailSuggestion(state.activeSuggestionIndex);
    } else if (event.key === 'Escape') {
      hideEmailSuggestions();
    }
  });

  domRefs.emailSuggestionsBox.addEventListener('mousedown', (event) => {
    const item = event.target.closest('.suggestion-item');
    if (!item) return;
    event.preventDefault();
    selectEmailSuggestion(Number(item.dataset.index));
  });

  document.getElementById('eye').addEventListener('click', (event) => {
    const visible = inputs.password.type === 'password';
    inputs.password.type = visible ? 'text' : 'password';
    event.currentTarget.setAttribute('aria-pressed', String(visible));
    event.currentTarget.setAttribute('aria-label', visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
    inputs.password.focus();
  });

  document.getElementById('clear').addEventListener('click', clearDraft);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    Object.keys(inputs).forEach(validateField);
    const firstInvalid = Object.keys(inputs).find((key) => !state.valid[key]);
    if (firstInvalid) {
      fields[firstInvalid].classList.remove('shake');
      void fields[firstInvalid].offsetWidth;
      fields[firstInvalid].classList.add('shake');
      inputs[firstInvalid].focus();
      return;
    }

    const elapsed = firstInputAt === null ? 0 : ((performance.now() - firstInputAt) / 1000).toFixed(1);
    document.getElementById('hello').textContent = `Chúc mừng, ${inputs.fullName.value.trim()}!`;
    document.getElementById('doneinfo').textContent =
      `Thông tin đã hợp lệ. Thời gian hoàn thành: ${elapsed} giây.`;
    form.classList.add('hidden');
    done.classList.add('is-visible');
    try {
      localStorage.removeItem(storageKey);
    } catch (error) {
      console.warn('Không thể xóa bản nháp sau khi gửi:', error);
    }
  });

  document.getElementById('again').addEventListener('click', () => {
    clearDraft();
    Object.keys(inputs).forEach((key) => {
      fields[key].classList.remove('is-valid', 'is-invalid');
      state.valid[key] = false;
    });
    updateProgress();
    done.classList.remove('is-visible');
    form.classList.remove('hidden');
    firstInputAt = null;
    inputs.fullName.focus();
  });

  try {
    const draft = JSON.parse(localStorage.getItem(storageKey) || 'null');
    if (draft) {
      if (Object.prototype.hasOwnProperty.call(draft, 'password')) {
        delete draft.password;
        try {
          localStorage.setItem(storageKey, JSON.stringify(draft));
        } catch (error) {
          console.warn('Không thể làm sạch mật khẩu khỏi bản nháp cũ:', error);
        }
      }
      if (window.FormKit.phoneCountry) window.FormKit.phoneCountry.setCountry(domRefs.countrySelect, draft.country);
      ['fullName', 'email', 'phone'].forEach((key) => {
        if (typeof draft[key] === 'string') inputs[key].value = draft[key];
      });
      Object.keys(inputs).forEach(validateField);
      banner.classList.remove('hidden');
      savedText.textContent = `Đã khôi phục nháp (${draft.updatedAt || 'vừa xong'})`;
    }
  } catch (error) {
    console.warn('Không thể khôi phục bản nháp:', error);
  }
})();