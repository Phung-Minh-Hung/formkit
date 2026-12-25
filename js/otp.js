/**
 * Nhiệm vụ: Xác thực tài khoản bằng mã OTP 6 số. Người dùng chọn xác thực bằng
 * email (gửi thật qua EmailJS) hoặc số điện thoại (SMS thật qua Firebase nếu bật trong
 * js/firebase-config.js, nếu không thì mô phỏng: mã hiện ở khung "Mã demo").
 * Chỉ cần xác thực xong MỘT kênh là được tạo tài khoản.
 * Phụ thuộc: js/email.min.js (EmailJS), js/firebase-phone.js + js/firebase-config.js (SMS thật),
 * js/validators.js (chuẩn hóa số điện thoại, nếu có).
 */
(function () {
  'use strict';

  window.FormKit = window.FormKit || {};

  // 1. CẤU HÌNH
  const EMAILJS_CONFIG = {
    publicKey: '-BQxIjY0s098vzMD1',
    serviceId: 'service_6l6t9cv',
    templateId: 'template_df0m6a5'
  };
  const OTP_LENGTH = 6;   // số chữ số của mã
  const OTP_SECONDS = 60; // thời gian hiệu lực của mã (giây)
  const MAX_TRIES = 3;    // số lần nhập sai tối đa cho mỗi mã

  const LABELS = {
    email: { name: 'email', field: 'Email', invalid: 'Hãy nhập email hợp lệ ở ô Email trước khi gửi mã.' },
    phone: { name: 'số điện thoại', field: 'Số điện thoại', invalid: 'Hãy nhập số điện thoại hợp lệ ở ô Số điện thoại trước khi gửi mã.' }
  };

  // 2. TRẠNG THÁI THEO TỪNG KÊNH
  function newChannel() {
    return {
      verified: false,      // đã xác thực thành công
      verifiedValue: '',    // giá trị (email/số) đã được xác thực
      code: null,           // mã đang hiệu lực
      target: '',           // giá trị mà mã đang hiệu lực được gửi tới
      expiresAt: 0,
      tries: 0,
      sending: false,
      verifying: false,
      real: false,          // true: mã do Firebase gửi bằng SMS thật
      confirmation: null,   // kết quả signInWithPhoneNumber của Firebase
      nextSendAt: 0,        // chưa được gửi lại trước thời điểm này
      msg: { text: '', kind: '' }
    };
  }
  const channels = { email: newChannel(), phone: newChannel() };
  let active = 'email';
  let ui = null;

  // 3. ĐỌC DỮ LIỆU TỪ FORM
  function fieldOf(channel) {
    return document.getElementById(channel === 'email' ? 'email' : 'phone').closest('.field');
  }

  // Giá trị hiện tại của kênh (đã chuẩn hóa), không phụ thuộc ô có hợp lệ hay chưa
  function currentValue(channel) {
    if (channel === 'email') {
      return document.getElementById('email').value.trim().toLowerCase();
    }
    const raw = document.getElementById('phone').value.trim();
    const validators = window.FormKit.validators;
    if (validators && validators.normalizePhone) {
      const normalized = validators.normalizePhone(raw, { countrySelect: document.getElementById('country') });
      if (normalized) return normalized;
    }
    return raw;
  }

  function maskValue(channel, value) {
    if (channel === 'email') {
      const parts = value.split('@');
      return parts.length === 2 ? `${parts[0].slice(0, 1)}***@${parts[1]}` : value;
    }
    return value.length > 6 ? `${value.slice(0, 4)}${'•'.repeat(value.length - 6)}${value.slice(-2)}` : value;
  }

  function getTarget(channel) {
    const value = currentValue(channel);
    const ok = Boolean(value) && fieldOf(channel).classList.contains('is-valid');
    return { ok, value, masked: ok ? maskValue(channel, value) : '' };
  }

  function isVerified(channel) {
    return channels[channel].verified && currentValue(channel) === channels[channel].verifiedValue;
  }

  function anyVerified() {
    return isVerified('email') || isVerified('phone');
  }

  // 3b. FIREBASE (SMS thật cho số điện thoại)
  let firebaseAuth = null;
  let recaptcha = null;

  function firebaseReady() {
    const conf = window.FormKit.firebaseConfig;
    return Boolean(conf && conf.enabled && window.FirebasePhone);
  }

  function getFirebaseAuth() {
    if (!firebaseAuth) {
      const conf = window.FormKit.firebaseConfig;
      const app = window.FirebasePhone.initializeApp({
        apiKey: conf.apiKey,
        authDomain: conf.authDomain,
        projectId: conf.projectId,
        appId: conf.appId
      });
      firebaseAuth = window.FirebasePhone.getAuth(app);
      firebaseAuth.languageCode = 'vi';
    }
    return firebaseAuth;
  }

  // Hủy reCAPTCHA cũ và thay ô chứa bằng một phần tử MỚI hoàn toàn.
  // (Dùng lại cùng một phần tử sẽ báo "reCAPTCHA has already been rendered in this element".)
  function resetRecaptchaContainer() {
    if (recaptcha) {
      try { recaptcha.clear(); } catch (error) { /* bỏ qua */ }
      recaptcha = null;
    }
    const old = document.getElementById('recaptcha-container');
    const fresh = document.createElement('div');
    fresh.id = 'recaptcha-container';
    old.replaceWith(fresh);
    return fresh;
  }

  // Mỗi lần gửi tạo một reCAPTCHA ẩn mới (Firebase dùng để chống lạm dụng)
  function newRecaptcha() {
    const container = resetRecaptchaContainer();
    recaptcha = new window.FirebasePhone.RecaptchaVerifier(getFirebaseAuth(), container, { size: 'invisible' });
    return recaptcha;
  }

  function firebaseErrorMessage(error) {
    const code = error && error.code;
    switch (code) {
      case 'auth/invalid-phone-number': return 'Firebase không chấp nhận số điện thoại này.';
      case 'auth/too-many-requests': return 'Gửi quá nhiều lần. Hãy thử lại sau ít phút.';
      case 'auth/quota-exceeded': return 'Đã hết hạn mức SMS của Firebase.';
      case 'auth/operation-not-allowed': return 'Chưa bật Phone sign-in hoặc chưa cho phép vùng SMS của nước này trong Firebase.';
      case 'auth/billing-not-enabled': return 'Firebase yêu cầu nâng lên gói Blaze để gửi SMS thật.';
      case 'auth/unauthorized-domain': return 'Tên miền của trang chưa được thêm vào Authorized domains trong Firebase.';
      case 'auth/captcha-check-failed': return 'Xác minh reCAPTCHA thất bại. Hãy thử lại.';
      case 'auth/network-request-failed': return 'Lỗi mạng. Kiểm tra kết nối rồi thử lại.';
      default: return `Không gửi được SMS${code ? ` (${code})` : ''}. Xem Console (F12) để biết thêm.`;
    }
  }

  // 4. HIỂN THỊ
  function setMsg(channel, text, kind) {
    channels[channel].msg = { text, kind: kind || '' };
    if (channel === active) render();
  }

  function remainingSeconds(ch) {
    return ch.code ? Math.max(0, Math.ceil((ch.expiresAt - Date.now()) / 1000)) : 0;
  }

  function render() {
    if (!ui) return;
    const ch = channels[active];
    const target = getTarget(active);
    const left = remainingSeconds(ch);
    const wait = Math.max(0, Math.ceil((ch.nextSendAt - Date.now()) / 1000));
    const done = isVerified(active);
    const simulated = active === 'phone' && !firebaseReady();

    ['email', 'phone'].forEach((name) => {
      const chip = name === 'email' ? ui.chipEmail : ui.chipPhone;
      const box = name === 'email' ? ui.channelEmail : ui.channelPhone;
      const verified = isVerified(name);
      chip.textContent = verified ? 'Đã xác thực ✓' : 'Chưa xác thực';
      box.classList.toggle('is-verified', verified);
    });

    ui.target.textContent = target.ok
      ? `Mã sẽ gửi tới ${target.masked}${simulated ? ' (mô phỏng)' : ''}.`
      : `Nhập ${LABELS[active].name} hợp lệ ở phía trên để nhận mã.`;

    ui.sendBtn.disabled = done || ch.sending || ch.verifying || wait > 0 || !target.ok;
    ui.sendBtn.textContent = ch.sending ? 'Đang gửi...' : (wait > 0 ? `Gửi lại (${wait}s)` : 'Gửi mã');
    ui.verifyBtn.disabled = done || !ch.code || ch.verifying;
    ui.verifyBtn.textContent = ch.verifying ? 'Đang kiểm tra...' : 'Xác nhận';
    ui.input.disabled = done;
    ui.countdown.textContent = left > 0 ? `Mã hết hạn sau ${left}s` : '';

    const showDemo = active === 'phone' && Boolean(ch.code) && !ch.real;
    ui.demo.classList.toggle('hidden', !showDemo);
    ui.demoCode.textContent = showDemo ? ch.code : '';

    ui.msg.textContent = ch.msg.text;
    ui.msg.className = `otp-msg ${ch.msg.kind}`;
  }

  function shake() {
    const row = ui.input.closest('.otp-row');
    row.classList.remove('shake');
    void row.offsetWidth;
    row.classList.add('shake');
  }

  // 5. GỬI MÃ
  function generateCode() {
    const n = crypto.getRandomValues(new Uint32Array(1))[0] % 10 ** OTP_LENGTH;
    return String(n).padStart(OTP_LENGTH, '0');
  }

  async function onSend() {
    const channel = active;
    const ch = channels[channel];
    const target = getTarget(channel);

    if (!target.ok) {
      setMsg(channel, LABELS[channel].invalid, 'bad');
      document.getElementById(channel === 'email' ? 'email' : 'phone').focus();
      return;
    }

    const code = generateCode();
    ch.sending = true;
    setMsg(channel, channel === 'email' ? 'Đang gửi mã xác thực qua email...' : 'Đang tạo mã mô phỏng...', 'info');

    if (channel === 'email') {
      if (!window.emailjs) {
        ch.sending = false;
        setMsg(channel, 'Không tải được thư viện EmailJS. Kiểm tra lại kết nối mạng.', 'bad');
        return;
      }
      try {
        await window.emailjs.send(EMAILJS_CONFIG.serviceId, EMAILJS_CONFIG.templateId, {
          to_email: target.value,
          passcode: code,
          time: `${OTP_SECONDS} giây`
        });
      } catch (error) {
        console.error('EmailJS OTP error:', error);
        ch.sending = false;
        setMsg(channel, 'Gửi mã thất bại. Vui lòng thử lại.', 'bad');
        return;
      }
    }

    let confirmation = null;
    if (channel === 'phone' && firebaseReady()) {
      try {
        confirmation = await window.FirebasePhone.signInWithPhoneNumber(getFirebaseAuth(), target.value, newRecaptcha());
      } catch (error) {
        console.error('Firebase phone error:', error);
        ch.sending = false;
        setMsg(channel, firebaseErrorMessage(error), 'bad');
        return;
      }
    }

    ch.sending = false;
    // Người dùng đã sửa email/số trong lúc đang gửi: bỏ mã này
    if (currentValue(channel) !== target.value) {
      setMsg(channel, 'Thông tin đã thay đổi trong lúc gửi. Hãy gửi mã mới.', 'bad');
      return;
    }

    ch.real = Boolean(confirmation);
    ch.confirmation = confirmation;
    ch.code = confirmation ? 'FIREBASE' : code; // mã thật do Firebase giữ, ở đây chỉ đánh dấu "đang chờ nhập mã"
    ch.target = target.value;
    ch.nextSendAt = Date.now() + OTP_SECONDS * 1000;
    ch.expiresAt = Date.now() + OTP_SECONDS * 1000;
    ch.tries = 0;
    if (channel === active) ui.input.value = '';
    setMsg(
      channel,
      channel === 'email'
        ? `Đã gửi mã tới ${target.masked}. Kiểm tra hộp thư (hoặc Spam).`
        : (confirmation
          ? `Đã gửi SMS tới ${target.masked}. Có thể mất vài chục giây.`
          : `Đã tạo mã mô phỏng cho ${target.masked}. Xem khung "Mã demo".`),
      'ok'
    );
    if (channel === active) ui.input.focus();
  }

  // 6. KIỂM TRA MÃ
  function registerWrongCode(channel) {
    const ch = channels[channel];
    ch.tries += 1;
    shake();
    ui.input.value = '';
    if (ch.tries >= MAX_TRIES) {
      ch.code = null;
      ch.confirmation = null;
      setMsg(channel, `Nhập sai quá ${MAX_TRIES} lần. Hãy gửi mã mới.`, 'bad');
    } else {
      setMsg(channel, `Mã chưa đúng, còn ${MAX_TRIES - ch.tries} lần thử.`, 'bad');
    }
  }

  async function onVerify() {
    const channel = active;
    const ch = channels[channel];
    const typed = ui.input.value.trim();

    if (typed.length !== OTP_LENGTH) {
      setMsg(channel, `Nhập đủ ${OTP_LENGTH} chữ số.`, 'bad');
      return;
    }
    if (!ch.code || Date.now() > ch.expiresAt) {
      ch.code = null;
      ch.confirmation = null;
      setMsg(channel, 'Mã chưa được gửi hoặc đã hết hạn. Hãy gửi mã mới.', 'bad');
      return;
    }
    if (currentValue(channel) !== ch.target) {
      ch.code = null;
      ch.confirmation = null;
      setMsg(channel, 'Thông tin đã thay đổi, mã cũ đã bị hủy. Hãy gửi mã mới.', 'bad');
      return;
    }

    if (ch.real) {
      // SMS thật: Firebase kiểm tra mã ở phía máy chủ của Google
      const confirmation = ch.confirmation;
      ch.verifying = true;
      render();
      try {
        await confirmation.confirm(typed);
      } catch (error) {
        ch.verifying = false;
        const errorCode = error && error.code;
        if (errorCode === 'auth/invalid-verification-code') {
          registerWrongCode(channel);
        } else if (errorCode === 'auth/code-expired') {
          ch.code = null;
          ch.confirmation = null;
          setMsg(channel, 'Mã đã hết hạn. Hãy gửi mã mới.', 'bad');
        } else {
          console.error('Firebase confirm error:', error);
          setMsg(channel, firebaseErrorMessage(error), 'bad');
        }
        return;
      }
      ch.verifying = false;
      // Ta chỉ cần xác thực số, không giữ phiên đăng nhập của Firebase
      try { await getFirebaseAuth().signOut(); } catch (error) { /* bỏ qua */ }
    } else if (typed !== ch.code) {
      registerWrongCode(channel);
      return;
    }

    ch.verified = true;
    ch.verifiedValue = ch.target;
    ch.code = null;
    ch.confirmation = null;
    ui.input.value = '';
    setMsg(channel, `✓ Đã xác thực ${LABELS[channel].name} thành công.`, 'ok');
  }

  // 7. KHI NGƯỜI DÙNG SỬA EMAIL / SỐ ĐIỆN THOẠI
  function onTargetChanged(channel) {
    const ch = channels[channel];
    const now = currentValue(channel);
    let message = '';

    // Sửa sang số/email khác (ví dụ gõ nhầm) thì được gửi mã mới ngay, không phải chờ
    if (ch.target && now !== ch.target) ch.nextSendAt = 0;

    if (ch.verified && now !== ch.verifiedValue) {
      ch.verified = false;
      ch.verifiedValue = '';
      message = `${LABELS[channel].field} đã thay đổi, cần xác thực lại.`;
    }
    if (ch.code && now !== ch.target) {
      ch.code = null;
      ch.confirmation = null;
      message = 'Thông tin đã thay đổi, mã cũ đã bị hủy. Hãy gửi mã mới.';
    }
    if (message) setMsg(channel, message, 'bad');
    else render();
  }

  // 8. ĐẶT LẠI (xóa nháp, nhập tài khoản khác)
  function reset() {
    channels.email = newChannel();
    channels.phone = newChannel();
    active = 'email';
    resetRecaptchaContainer();
    if (ui) {
      ui.radios.forEach((radio) => { radio.checked = radio.value === 'email'; });
      ui.input.value = '';
      render();
    }
  }

  // 9. KHỞI TẠO
  document.addEventListener('DOMContentLoaded', () => {
    ui = {
      radios: [...document.querySelectorAll('input[name="otpChannel"]')],
      channelEmail: document.getElementById('channelEmail'),
      channelPhone: document.getElementById('channelPhone'),
      chipEmail: document.getElementById('chipEmail'),
      chipPhone: document.getElementById('chipPhone'),
      target: document.getElementById('otpTarget'),
      input: document.getElementById('otpInput'),
      sendBtn: document.getElementById('sendOtpBtn'),
      verifyBtn: document.getElementById('verifyOtpBtn'),
      demo: document.getElementById('otpDemo'),
      demoCode: document.getElementById('otpDemoCode'),
      msg: document.getElementById('otpMsg'),
      countdown: document.getElementById('otpCountdown')
    };
    if (!ui.input) return;

    if (window.emailjs) window.emailjs.init({ publicKey: EMAILJS_CONFIG.publicKey });

    ui.radios.forEach((radio) => {
      radio.addEventListener('change', () => {
        if (!radio.checked) return;
        active = radio.value;
        ui.input.value = '';
        render();
      });
    });
    ui.sendBtn.addEventListener('click', onSend);
    ui.verifyBtn.addEventListener('click', onVerify);
    ui.input.addEventListener('input', () => {
      ui.input.value = ui.input.value.replace(/\D/g, '').slice(0, OTP_LENGTH);
    });
    ui.input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        onVerify();
      }
    });

    document.getElementById('email').addEventListener('input', () => onTargetChanged('email'));
    document.getElementById('phone').addEventListener('input', () => onTargetChanged('phone'));
    document.getElementById('country').addEventListener('change', () => onTargetChanged('phone'));

    // Chặn gửi form nếu chưa xác thực được kênh nào
    document.getElementById('form').addEventListener('submit', (event) => {
      if (!anyVerified()) {
        event.preventDefault();
        event.stopImmediatePropagation();
        setMsg(active, 'Hãy xác thực email hoặc số điện thoại trước khi tạo tài khoản.', 'bad');
        ui.input.closest('.field').scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    }, true);

    // Cập nhật đếm ngược mỗi giây và xử lý mã hết hạn
    setInterval(() => {
      ['email', 'phone'].forEach((name) => {
        const ch = channels[name];
        if (ch.code && Date.now() > ch.expiresAt) {
          ch.code = null;
          ch.confirmation = null;
          ch.msg = { text: 'Mã đã hết hạn sau 60 giây. Hãy gửi mã mới.', kind: 'bad' };
        }
      });
      render();
    }, 1000);

    render();
  });

  window.FormKit.otp = { reset, isVerified: anyVerified };
})();