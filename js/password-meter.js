/**
 * Cập nhật thanh độ mạnh và checklist mật khẩu theo cấu trúc của index.html.
 */
(function () {
  'use strict';

  window.FormKit = window.FormKit || {};

  function evaluatePasswordRules(rawValue, rules, domRefs) {
    const meter = domRefs.meter;
    const label = domRefs.mlabel;
    const score = [rules.length, rules.lower, rules.upper, rules.number, rules.special]
      .filter(Boolean).length;
    const level = rawValue.length === 0 ? 0 : Math.min(4, score);

    meter.dataset.l = String(level);
    label.dataset.l = String(level);

    if (level === 0) {
      label.textContent = '';
    } else if (level <= 1) {
      label.textContent = 'Mật khẩu yếu';
    } else if (level <= 2) {
      label.textContent = 'Mật khẩu trung bình';
    } else if (level === 3) {
      label.textContent = 'Mật khẩu khá';
    } else {
      label.textContent = 'Mật khẩu mạnh';
    }

    domRefs.passwordChecklist.querySelectorAll('li[data-rule]').forEach((item) => {
      item.classList.toggle('is-valid', Boolean(rules[item.dataset.rule]));
    });
  }

  window.FormKit.passwordMeter = { evaluatePasswordRules };
})();
