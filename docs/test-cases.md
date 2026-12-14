/**
 * Nhiệm vụ: Khởi tạo DOM references, trạng thái ứng dụng, kết nối các module
 * và khôi phục bản nháp khi DOMContentLoaded (chạy cuối cùng).
 * Phụ thuộc: js/config.js, js/validators.js, js/storage.js, js/password-meter.js,
 * js/email-suggest.js, js/ui-feedback.js, js/form.js.
 */
(function () {
  'use strict';

  const { defaultHints } = window.FormKit.config;
  const {
    saveDraftToStorage,
    restoreDraftFromStorage,
    clearDraftFromStorage
  } = window.FormKit.storage;
  const { hideEmailSuggestions } = window.FormKit.emailSuggest;
  const {
    showBanner,
    startHciTimerIfNeeded,
    stopHciTimer,
    resetHciMetrics,
    incrementPreventedErrors
  } = window.FormKit.uiFeedback;
  const { createValidateSingleField, bindFormEvents } = window.FormKit.form;

  // 2. TRUY XUẤT CÁC PHẦN TỬ DOM
  const form = document.getElementById('smartRegisterForm');
  const inputs = {
    fullName: document.getElementById('fullName'),
    email: document.getElementById('email'),
    phone: document.getElementById('phone'),
    password: document.getElementById('password')
  };

  const groups = {
    fullName: document.getElementById('group-fullName'),
    email: document.getElementById('group-email'),
    phone: document.getElementById('group-phone'),
    password: document.getElementById('group-password')
  };

  const messages = {
    fullName: document.getElementById('msg-fullName'),
    email: document.getElementById('msg-email'),
    phone: document.getElementById('msg-phone'),
    password: document.getElementById('msg-password')
  };

  const domRefs = {
    nameCharCount: document.getElementById('nameCharCount'),
    carrierBadge: document.getElementById('carrierBadge'),
    emailSuggestionsBox: document.getElementById('emailSuggestions'),
    strengthBarFill: document.getElementById('strengthBarFill'),
    strengthLabel: document.getElementById('strengthLabel'),
    passwordChecklist: document.getElementById('passwordChecklist'),
    togglePasswordBtn: document.getElementById('togglePasswordBtn'),
    eyeOpenIcon: document.getElementById('eyeOpenIcon'),
    eyeClosedIcon: document.getElementById('eyeClosedIcon'),

    draftBadge: document.getElementById('draftBadge'),
    draftDot: document.getElementById('draftDot'),
    draftText: document.getElementById('draftText'),
    clearDraftBtn: document.getElementById('clearDraftBtn'),

    statusBanner: document.getElementById('statusBanner'),
    statusBannerIcon: document.getElementById('statusBannerIcon'),
    statusBannerTitle: document.getElementById('statusBannerTitle'),
    statusBannerDesc: document.getElementById('statusBannerDesc'),
    closeBannerBtn: document.getElementById('closeBannerBtn'),

    metricTime: document.getElementById('metricTime'),
    metricPrevented: document.getElementById('metricPrevented'),
    metricLatency: document.getElementById('metricLatency'),
    validProgressText: document.getElementById('validProgressText'),
    validProgressBar: document.getElementById('validProgressBar'),
    hciInsightText: document.getElementById('hciInsightText')
  };

  // 3. TRẠNG THÁI ỨNG DỤNG & BỘ ĐO HCI
  const state = {
    touched: { fullName: false, email: false, phone: false, password: false },
    valid: { fullName: false, email: false, phone: false, password: false },
    hadError: { fullName: false, email: false, phone: false, password: false },
    activeSuggestionIndex: -1,
    currentSuggestions: [],
    hci: {
      startTime: null,
      timerId: null,
      elapsedSeconds: 0,
      errorsPrevented: 0,
      lastLatencyMs: 0.2
    }
  };

  const context = {
    form,
    inputs,
    groups,
    messages,
    defaultHints,
    domRefs,
    state,
    validateSingleField: null,
    saveDraftToStorage: null,
    clearDraftFromStorage: null,
    hideEmailSuggestions: null,
    showBanner: null,
    startHciTimerIfNeeded: null,
    stopHciTimer: null,
    resetHciMetrics: null,
    incrementPreventedErrors: null
  };

  context.validateSingleField = createValidateSingleField(context);
  context.saveDraftToStorage = () => saveDraftToStorage(context);
  context.clearDraftFromStorage = (showNotif) => clearDraftFromStorage(showNotif, context);
  context.hideEmailSuggestions = () => hideEmailSuggestions(context);
  context.showBanner = (type, title, desc) => showBanner(type, title, desc, domRefs);
  context.startHciTimerIfNeeded = () => startHciTimerIfNeeded(state, domRefs.metricTime);
  context.stopHciTimer = () => stopHciTimer(state);
  context.resetHciMetrics = () => resetHciMetrics(state, domRefs);
  context.incrementPreventedErrors = () => incrementPreventedErrors(state, domRefs.metricPrevented);

  bindFormEvents(context);

  // Khởi tạo: Khôi phục nháp nếu có khi tải trang
  window.addEventListener('DOMContentLoaded', () => {
    restoreDraftFromStorage(context);
  });
})();