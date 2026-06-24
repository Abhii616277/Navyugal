/* ===================================================
   CUSTOMER.JS — Customer login & registration logic
   =================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initPasswordToggles();

  /* ══════════════════════════════════════════════════
     CUSTOMER LOGIN PAGE
  ══════════════════════════════════════════════════ */
  const loginForm = document.getElementById('customer-login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', e => {
      e.preventDefault();
      const btn   = loginForm.querySelector('[type="submit"]');
      const email = document.getElementById('c-email').value.trim();
      const pw    = document.getElementById('c-password').value;

      let valid = true;

      if (!validateEmail(email)) {
        showFieldError(document.getElementById('c-email'), 'Enter a valid email address');
        valid = false;
      } else clearFieldError(document.getElementById('c-email'));

      if (!pw) {
        showFieldError(document.getElementById('c-password'), 'Password is required');
        valid = false;
      } else clearFieldError(document.getElementById('c-password'));

      if (!valid) return;

      setButtonLoading(btn, true);

      fetch('http://localhost:8000/api/customer/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: pw })
      })
      .then(res => {
        if (!res.ok) {
          return res.json().then(err => { throw new Error(err.detail || 'Login failed'); });
        }
        return res.json();
      })
      .then(data => {
        setSession({ 
          role: 'customer', 
          id: data.id, 
          name: data.name, 
          email: data.email, 
          token: data.token 
        });
        showToast('Login successful! Redirecting...', 'success');
        setTimeout(() => window.location.href = 'customer-dashboard.html', 1500);
      })
      .catch(err => {
        showToast(err.message, 'error');
        setButtonLoading(btn, false);
      });
    });
  }

  /* ══════════════════════════════════════════════════
     CUSTOMER REGISTRATION PAGE
  ══════════════════════════════════════════════════ */
  const regForm = document.getElementById('customer-reg-form');
  if (regForm) {
    regForm.addEventListener('submit', e => {
      e.preventDefault();

      const btn   = regForm.querySelector('[type="submit"]');
      let   valid = true;

      const name  = document.getElementById('cr-name');
      if (!name.value.trim() || name.value.trim().length < 2) {
        showFieldError(name, 'Full name must be at least 2 characters'); valid = false;
      } else clearFieldError(name);

      const email = document.getElementById('cr-email');
      if (!validateEmail(email.value.trim())) {
        showFieldError(email, 'Enter a valid email address'); valid = false;
      } else clearFieldError(email);

      const phone = document.getElementById('cr-phone');
      if (!validatePhone(phone.value.trim())) {
        showFieldError(phone, 'Enter a valid 10-digit Indian mobile number'); valid = false;
      } else clearFieldError(phone);

      const pw   = document.getElementById('cr-pw');
      const cpw  = document.getElementById('cr-cpw');

      if (pw.value.length < 8) {
        showFieldError(pw, 'Password must be at least 8 characters'); valid = false;
      } else clearFieldError(pw);

      if (cpw.value !== pw.value) {
        showFieldError(cpw, 'Passwords do not match'); valid = false;
      } else clearFieldError(cpw);

      const terms = document.getElementById('cr-terms');
      if (terms && !terms.checked) {
        showToast('Please accept the terms and conditions', 'warning');
        valid = false;
      }

      if (!valid) return;

      setButtonLoading(btn, true);

      const customerEmail = email.value.trim();

      fetch('http://localhost:8000/api/customer/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: name.value.trim(),
          email: customerEmail,
          phone: phone.value.trim(),
          password: pw.value
        })
      })
      .then(res => {
        if (!res.ok) {
          return res.json().then(err => { throw new Error(err.detail || 'Failed to request OTP'); });
        }
        return res.json();
      })
      .then(() => {
        showToast('Verification code sent to your email!', 'success');
        // Show OTP modal
        document.getElementById('otp-email-display').textContent = customerEmail;
        const modal = document.getElementById('otp-modal');
        modal.style.display = 'flex';
        
        // Clear previous errors/inputs
        document.getElementById('cr-otp-code').value = '';
        document.getElementById('otp-modal-error').textContent = '';
      })
      .catch(err => {
        showToast(err.message, 'error');
        setButtonLoading(btn, false);
      });
    });

    // Wire up Cancel button inside OTP Modal
    document.getElementById('otp-cancel-btn')?.addEventListener('click', () => {
      document.getElementById('otp-modal').style.display = 'none';
      const btn = regForm.querySelector('[type="submit"]');
      setButtonLoading(btn, false);
    });

    // Wire up Verification Form submit inside OTP Modal
    document.getElementById('otp-verify-form')?.addEventListener('submit', e => {
      e.preventDefault();
      const otpCode = document.getElementById('cr-otp-code').value.trim();
      const errEl = document.getElementById('otp-modal-error');
      
      if (!otpCode || otpCode.length !== 6) {
        errEl.textContent = 'Please enter a valid 6-digit code';
        errEl.style.display = 'block';
        return;
      }
      errEl.textContent = '';

      const customerEmail = document.getElementById('cr-email').value.trim();
      const submitBtn = regForm.querySelector('[type="submit"]');

      fetch('http://localhost:8000/api/customer/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: customerEmail,
          otp: otpCode
        })
      })
      .then(res => {
        if (!res.ok) {
          return res.json().then(err => { throw new Error(err.detail || 'Verification failed'); });
        }
        return res.json();
      })
      .then(() => {
        document.getElementById('otp-modal').style.display = 'none';
        showToast('Account verified & created! Awaiting admin verification.', 'success', 4000);
        setTimeout(() => window.location.href = 'customer-login.html', 2000);
      })
      .catch(err => {
        errEl.textContent = err.message;
        errEl.style.display = 'block';
      });
    });
  }

  /* ══════════════════════════════════════════════════
     CUSTOMER DASHBOARD PAGE
  ══════════════════════════════════════════════════ */
  const customerDash = document.getElementById('customer-dashboard-root');
  if (customerDash) {
    const session = requireSession('customer', 'customer-login.html');

    // Fetch latest profile from backend
    fetch(`http://localhost:8000/api/customer/profile?token=${session.token}`)
      .then(res => {
        if (!res.ok) throw new Error('Session expired');
        return res.json();
      })
      .then(customer => {
        setText('cd-name',          customer.fullName);
        setText('cd-email',         customer.email);
        setText('cd-phone',         customer.phone);
        setText('cd-date',          formatDate(customer.createdAt));
        setText('cd-avatar-letter', customer.fullName?.[0]?.toUpperCase() || 'C');

        const statusEl = document.getElementById('cd-status');
        if (statusEl) statusEl.innerHTML = statusBadge(customer.status);

        // Status banner
        const bannerEl = document.getElementById('cd-status-banner');
        if (bannerEl) {
          const banners = {
            pending:  '⏳ Your account is under review. An admin will verify it shortly.',
            verified: '✅ Your account has been verified! You now have full access.',
            rejected: '❌ Your account was rejected. Please contact support for assistance.',
          };
          bannerEl.textContent = banners[customer.status] || banners.pending;
        }
      })
      .catch(err => {
        showToast(err.message, 'error');
        clearSession();
        setTimeout(() => window.location.href = 'customer-login.html', 1500);
      });

    document.getElementById('cd-logout')?.addEventListener('click', () => {
      clearSession();
      window.location.href = 'customer-login.html';
    });
  }

  /* ─── Helpers ──────────────────────────────────────── */
  function setText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }
});
