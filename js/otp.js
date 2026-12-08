(function () {
  const EMAILJS_CONFIG = {
    publicKey: "-BQxIjY0s098vzMD1",
    serviceId: "service_6l6t9cv",
    templateId: "template_df0m6a5",
    ttlSeconds: 60,
  };

  let otpState = {
    code: null,
    expiresAt: 0,
    remaining: 0,
    timerId: null,
    isVerified: false,
  };

  function getElements() {
    return {
      form: document.getElementById("form"),
      emailInput: document.getElementById("email"),
      otpInput: document.getElementById("otpInput"),
      sendBtn: document.getElementById("sendOtpBtn"),
      verifyBtn: document.getElementById("verifyOtpBtn"),
      countdownEl: document.getElementById("otpCountdown"),
      msgEl: document.getElementById("otpMsg"),
    };
  }

  function setOtpMessage(text, isError = false) {
    const { msgEl } = getElements();
    if (!msgEl) return;
    msgEl.textContent = text;
    msgEl.style.color = isError ? "#d93025" : "#137333";
  }

  function generateCode() {
    return String(Math.floor(100000 + Math.random() * 900000));
  }

  function isValidEmail(val) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());
  }

  function renderCountdown() {
    const { countdownEl, sendBtn } = getElements();
    if (otpState.remaining > 0) {
      if (countdownEl) countdownEl.textContent = `Còn ${otpState.remaining}s`;
      if (sendBtn) {
        sendBtn.disabled = true;
        sendBtn.textContent = `Gửi lại (${otpState.remaining}s)`;
      }
    } else {
      if (countdownEl) countdownEl.textContent = "";
      if (sendBtn) {
        sendBtn.disabled = false;
        sendBtn.textContent = "Gửi mã OTP";
      }
    }
  }

  function startTimer(seconds) {
    if (otpState.timerId) {
      clearInterval(otpState.timerId);
      otpState.timerId = null;
    }

    otpState.remaining = seconds;
    otpState.expiresAt = Date.now() + seconds * 1000;
    renderCountdown();

    otpState.timerId = setInterval(() => {
      const left = Math.max(0, Math.ceil((otpState.expiresAt - Date.now()) / 1000));
      otpState.remaining = left;
      renderCountdown();

      if (left <= 0) {
        clearInterval(otpState.timerId);
        otpState.timerId = null;
        otpState.code = null;
        setOtpMessage("Mã OTP đã hết hạn sau 60 giây. Hãy bấm gửi lại mã mới.", true);
      }
    }, 1000);
  }

  async function onSendOtp() {
    const { emailInput, sendBtn } = getElements();
    const email = emailInput ? emailInput.value.trim() : "";

    if (!isValidEmail(email)) {
      setOtpMessage("Vui lòng nhập email hợp lệ ở ô Email trước khi gửi OTP.", true);
      if (emailInput) emailInput.focus();
      return;
    }

    if (!window.emailjs) {
      setOtpMessage("Không tải được thư viện EmailJS. Kiểm tra lại kết nối mạng.", true);
      return;
    }

    const passcode = generateCode();
    otpState.isVerified = false;

    if (sendBtn) {
      sendBtn.disabled = true;
      sendBtn.textContent = "Đang gửi...";
    }
    setOtpMessage("Đang gửi mã xác thực qua email...", false);

    try {
      await window.emailjs.send(
        EMAILJS_CONFIG.serviceId,
        EMAILJS_CONFIG.templateId,
        {
          to_email: email,
          passcode: passcode,
          time: `${EMAILJS_CONFIG.ttlSeconds} giây`,
        }
      );

      otpState.code = passcode;
      startTimer(EMAILJS_CONFIG.ttlSeconds);
      setOtpMessage(`Đã gửi mã OTP tới ${email}. Kiểm tra hộp thư (hoặc Spam).`, false);
    } catch (err) {
      console.error("EmailJS OTP error:", err);
      if (sendBtn) {
        sendBtn.disabled = false;
        sendBtn.textContent = "Gửi mã OTP";
      }
      setOtpMessage("Gửi mã OTP thất bại. Vui lòng thử lại.", true);
    }
  }

  function onVerifyOtp() {
    const { otpInput } = getElements();
    const typed = otpInput ? otpInput.value.trim() : "";

    if (!otpState.code || Date.now() > otpState.expiresAt) {
      otpState.code = null;
      otpState.isVerified = false;
      setOtpMessage("Mã OTP chưa được gửi hoặc đã hết hạn.", true);
      return false;
    }

    if (typed !== otpState.code) {
      otpState.isVerified = false;
      setOtpMessage("Mã OTP chưa đúng. Vui lòng kiểm tra lại.", true);
      return false;
    }

    if (otpState.timerId) {
      clearInterval(otpState.timerId);
      otpState.timerId = null;
    }
    otpState.remaining = 0;
    otpState.code = null;
    otpState.isVerified = true;
    renderCountdown();
    setOtpMessage("Đã xác thực OTP thành công!", false);
    return true;
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (window.emailjs) {
      window.emailjs.init({ publicKey: EMAILJS_CONFIG.publicKey });
    }

    const { form, otpInput, sendBtn, verifyBtn } = getElements();
    if (sendBtn) sendBtn.addEventListener("click", onSendOtp);
    if (verifyBtn) verifyBtn.addEventListener("click", onVerifyOtp);

    if (otpInput) {
      otpInput.addEventListener("input", () => {
        otpInput.value = otpInput.value.replace(/\D/g, "").slice(0, 6);
      });
    }

    // Chặn gửi form nếu chưa xác thực OTP
    if (form) {
      form.addEventListener(
        "submit",
        (event) => {
          if (!otpState.isVerified) {
            event.preventDefault();
            event.stopImmediatePropagation();
            setOtpMessage("Vui lòng gửi và xác nhận mã OTP trước khi tạo tài khoản.", true);
          }
        },
        true
      );
    }
  });
})();