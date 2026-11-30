/**
 * Nhiệm vụ: Cập nhật trạng thái trực quan của từng trường (viền xanh/đỏ, icon,
 * thông báo lỗi), hộp thông báo banner hệ thống, và bộ đo/hiển thị chỉ số HCI.
 * Phụ thuộc: Không phụ thuộc file JS khác.
 */
(function () {
  'use strict';

  window.FormKit = window.FormKit || {};

  function updateValidProgress(context) {
    const { state, domRefs } = context;
    const { validProgressText, validProgressBar, hciInsightText } = domRefs;

    const validCount = Object.values(state.valid).filter(Boolean).length;
    const percent = (validCount / 4) * 100;
    validProgressText.textContent = `${validCount} / 4 trường`;
    validProgressBar.style.width = `${percent}%`;

    if (validCount === 4) {
      hciInsightText.textContent = `Tất cả 4 trường đã hợp lệ trong ${state.hci.elapsedSeconds.toFixed(1)}s với độ trễ phản hồi ${state.hci.lastLatencyMs}ms.`;
    } else if (validCount > 0) {
      hciInsightText.textContent = `Đang nhập liệu: ${validCount}/4 trường đạt chuẩn. Phản hồi trực quan cập nhật tức thì dưới 50ms.`;
    } else {
      hciInsightText.textContent = 'Bắt đầu gõ vào bất kỳ ô nào để kích hoạt đồng hồ đo hiệu suất tương tác và tự động lưu nháp.';
    }
  }

  function applyFieldVisualState(fieldName, result, context) {
    const { groups, messages, state, incrementPreventedErrors } = context;
    const group = groups[fieldName];
    const msgEl = messages[fieldName];

    group.classList.remove('is-valid', 'is-invalid');

    if (result.status === 'valid') {
      group.classList.add('is-valid');
      msgEl.className = 'feedback-msg text-emerald-600 font-medium';
      msgEl.textContent = `✓ ${result.message}`;
      state.valid[fieldName] = true;

      // Nếu trường này từng bị báo lỗi và người dùng vừa sửa lại đúng -> ghi nhận 1 lỗi định dạng được ngăn chặn
      if (state.hadError[fieldName]) {
        state.hadError[fieldName] = false;
        incrementPreventedErrors();
      }
    } else if (result.status === 'invalid') {
      group.classList.add('is-invalid');
      msgEl.className = 'feedback-msg text-rose-600 font-medium';
      msgEl.textContent = `! ${result.message}`;
      state.valid[fieldName] = false;
      state.hadError[fieldName] = true;
    } else {
      // Trạng thái trung tính
      msgEl.className = 'feedback-msg text-slate-500';
      msgEl.textContent = result.message;
      state.valid[fieldName] = false;
      state.hadError[fieldName] = false;
    }

    updateValidProgress(context);
  }

  function showBanner(type, title, desc, domRefs) {
    const { statusBanner, statusBannerIcon, statusBannerTitle, statusBannerDesc } = domRefs;

    statusBanner.classList.remove('hidden', 'bg-emerald-50', 'border-emerald-200', 'text-emerald-900',
      'bg-rose-50', 'border-rose-200', 'text-rose-900',
      'bg-blue-50', 'border-blue-200', 'text-blue-900');

    if (type === 'success') {
      statusBanner.classList.add('bg-emerald-50', 'border-emerald-200', 'text-emerald-900');
      statusBannerIcon.innerHTML = '<svg class="w-5 h-5 text-emerald-600" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>';
    } else if (type === 'error') {
      statusBanner.classList.add('bg-rose-50', 'border-rose-200', 'text-rose-900');
      statusBannerIcon.innerHTML = '<svg class="w-5 h-5 text-rose-600" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"/></svg>';
    } else {
      statusBanner.classList.add('bg-blue-50', 'border-blue-200', 'text-blue-900');
      statusBannerIcon.innerHTML = '<svg class="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z"/></svg>';
    }

    statusBannerTitle.textContent = title;
    statusBannerDesc.textContent = desc;
  }

  function startHciTimerIfNeeded(state, metricTime) {
    if (state.hci.startTime !== null) return;
    state.hci.startTime = performance.now();
    state.hci.timerId = setInterval(() => {
      state.hci.elapsedSeconds = (performance.now() - state.hci.startTime) / 1000;
      metricTime.textContent = `${state.hci.elapsedSeconds.toFixed(1)}s`;
    }, 100);
  }

  function stopHciTimer(state) {
    if (state.hci.timerId) {
      clearInterval(state.hci.timerId);
      state.hci.timerId = null;
    }
  }

  function resetHciMetrics(state, domRefs) {
    const { metricTime, metricPrevented } = domRefs;
    stopHciTimer(state);
    state.hci.startTime = null;
    state.hci.elapsedSeconds = 0;
    state.hci.errorsPrevented = 0;
    metricTime.textContent = '0.0s';
    metricPrevented.textContent = '0';
  }

  function incrementPreventedErrors(state, metricPrevented) {
    state.hci.errorsPrevented += 1;
    metricPrevented.textContent = String(state.hci.errorsPrevented);
  }

  window.FormKit.uiFeedback = {
    updateValidProgress,
    applyFieldVisualState,
    showBanner,
    startHciTimerIfNeeded,
    stopHciTimer,
    resetHciMetrics,
    incrementPreventedErrors
  };
})();