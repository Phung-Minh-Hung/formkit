/**
 * Nhiệm vụ: Xử lý gợi ý tên miền email tự động khi gõ "@", hiển thị dropdown
 * và hỗ trợ chọn bằng chuột hoặc bàn phím.
 * Phụ thuộc: js/config.js.
 */
(function () {
  'use strict';

  window.FormKit = window.FormKit || {};

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function hideEmailSuggestions(context) {
    const { domRefs, state } = context;
    domRefs.emailSuggestionsBox.classList.add('hidden');
    state.currentSuggestions = [];
    state.activeSuggestionIndex = -1;
  }

  function renderEmailSuggestions(context) {
    const { domRefs, state } = context;
    const { emailSuggestionsBox } = domRefs;

    emailSuggestionsBox.innerHTML = state.currentSuggestions
      .map((item, idx) => {
        const isActive = idx === state.activeSuggestionIndex ? 'active' : '';
        return `
          <div class="suggestion-item ${isActive}" data-index="${idx}" role="option" aria-selected="${idx === state.activeSuggestionIndex}">
            <span class="truncate font-medium">${escapeHtml(item.fullEmail)}</span>
            <span class="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-500 ml-2 shrink-0">${escapeHtml(item.tag)}</span>
          </div>
        `;
      })
      .join('');

    emailSuggestionsBox.classList.remove('hidden');
  }

  function handleEmailSuggestions(context) {
    const { EMAIL_DOMAINS } = window.FormKit.config;
    const { inputs, state } = context;
    const val = inputs.email.value.trim();
    const atIndex = val.indexOf('@');

    // Chỉ mở gợi ý khi người dùng đã gõ ký tự '@'
    if (atIndex === -1 || atIndex === 0) {
      hideEmailSuggestions(context);
      return;
    }

    const localPart = val.slice(0, atIndex);
    const typedDomain = val.slice(atIndex + 1).toLowerCase();

    // Lọc các tên miền khớp với phần người dùng đang gõ sau '@'
    const matches = EMAIL_DOMAINS.filter((item) =>
      item.domain.startsWith(typedDomain) && item.domain !== typedDomain
    );

    if (matches.length === 0) {
      hideEmailSuggestions(context);
      return;
    }

    state.currentSuggestions = matches.map((m) => ({
      fullEmail: `${localPart}@${m.domain}`,
      domain: m.domain,
      tag: m.tag
    }));
    state.activeSuggestionIndex = 0;

    renderEmailSuggestions(context);
  }

  function selectEmailSuggestion(index, context) {
    const { inputs, state, validateSingleField, saveDraftToStorage, incrementPreventedErrors } = context;
    const chosen = state.currentSuggestions[index];
    if (!chosen) return;

    inputs.email.value = chosen.fullEmail;
    hideEmailSuggestions(context);
    validateSingleField('email');
    saveDraftToStorage();
    incrementPreventedErrors(); // Gợi ý giúp tránh gõ sai đuôi tên miền
    inputs.email.focus();
  }

  window.FormKit.emailSuggest = {
    escapeHtml,
    hideEmailSuggestions,
    renderEmailSuggestions,
    handleEmailSuggestions,
    selectEmailSuggestion
  };
})();