/**
 * Nhiệm vụ: Tính điểm độ mạnh mật khẩu, cập nhật thanh đo độ mạnh và
 * cập nhật danh sách kiểm tra 5 tiêu chí mật khẩu theo thời gian thực.
 * Phụ thuộc: Không phụ thuộc file JS khác.
 */
(function () {
  'use strict';

  window.FormKit = window.FormKit || {};

  function updateStrengthMeter(percent, label, barColorClass, textColorClass, domRefs) {
    const { strengthBarFill, strengthLabel } = domRefs;
    strengthBarFill.style.width = `${percent}%`;
    strengthBarFill.className = `strength-bar-fill ${barColorClass}`;
    strengthLabel.textContent = label;
    strengthLabel.className = `text-xs font-semibold ${textColorClass}`;
  }

  function updatePasswordChecklist(rules, hasInput, domRefs) {
    const { passwordChecklist } = domRefs;
    const items = passwordChecklist.querySelectorAll('li[data-rule]');
    items.forEach((li) => {
      const ruleKey = li.getAttribute('data-rule');
      const passed = Boolean(rules[ruleKey]);
      const dot = li.querySelector('.rule-dot');

      if (passed) {
        li.className = 'flex items-center gap-1.5 text-emerald-700 font-medium transition-colors' +
          (ruleKey === 'special' ? ' sm:col-span-2' : '');
        dot.textContent = '✓';
        dot.className = 'rule-dot w-4 h-4 rounded-full bg-emerald-100 text-emerald-700 inline-flex items-center justify-center text-[10px] font-bold';
      } else {
        li.className = `flex items-center gap-1.5 ${hasInput ? 'text-slate-600' : 'text-slate-500'} transition-colors` +
          (ruleKey === 'special' ? ' sm:col-span-2' : '');
        dot.textContent = '○';
        dot.className = 'rule-dot w-4 h-4 rounded-full bg-slate-100 text-slate-400 inline-flex items-center justify-center text-[10px] font-bold';
      }
    });
  }

  function evaluatePasswordRules(rawValue, rules, domRefs) {
    // Cập nhật giao diện Checklist 5 tiêu chí
    updatePasswordChecklist(rules, rawValue.length > 0, domRefs);

    if (rawValue.length === 0) {
      updateStrengthMeter(0, 'Chưa nhập mật khẩu', 'bg-slate-300', 'text-slate-400', domRefs);
      return;
    }

    // Tính điểm độ mạnh mật khẩu (0 - 100)
    let score = 0;
    if (rules.length) score += 25;
    if (rules.lengthStrong) score += 15;
    if (rules.lower) score += 15;
    if (rules.upper) score += 15;
    if (rules.number) score += 15;
    if (rules.special) score += 15;

    if (score < 45) {
      updateStrengthMeter(25, 'Độ mạnh: Yếu', 'bg-rose-500', 'text-rose-600', domRefs);
    } else if (score < 70) {
      updateStrengthMeter(55, 'Độ mạnh: Trung bình', 'bg-amber-500', 'text-amber-600', domRefs);
    } else if (score < 90) {
      updateStrengthMeter(80, 'Độ mạnh: Mạnh', 'bg-emerald-500', 'text-emerald-600', domRefs);
    } else {
      updateStrengthMeter(100, 'Độ mạnh: Rất mạnh', 'bg-emerald-600', 'text-emerald-700', domRefs);
    }
  }

  window.FormKit.passwordMeter = {
    updateStrengthMeter,
    updatePasswordChecklist,
    evaluatePasswordRules
  };
})();