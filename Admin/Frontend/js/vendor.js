/* ===================================================
   VENDOR.JS — Vendor login & registration logic
   =================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initPasswordToggles();
  initFileUploads();

  /* ══════════════════════════════════════════════════
     VENDOR LOGIN PAGE
  ══════════════════════════════════════════════════ */
  const loginForm = document.getElementById('vendor-login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', e => {
      e.preventDefault();
      const btn   = loginForm.querySelector('[type="submit"]');
      const email = document.getElementById('v-email').value.trim();
      const pw    = document.getElementById('v-password').value;

      let valid = true;

      if (!validateEmail(email)) {
        showFieldError(document.getElementById('v-email'), 'Enter a valid email address');
        valid = false;
      } else {
        clearFieldError(document.getElementById('v-email'));
      }

      if (!pw) {
        showFieldError(document.getElementById('v-password'), 'Password is required');
        valid = false;
      } else {
        clearFieldError(document.getElementById('v-password'));
      }

      if (!valid) return;

      setButtonLoading(btn, true);

      fetch('http://localhost:8000/api/vendor/login', {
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
          role: 'vendor', 
          id: data.id, 
          name: data.name, 
          email: data.email, 
          token: data.token 
        });
        showToast('Login successful! Redirecting...', 'success');
        setTimeout(() => window.location.href = 'vendor-dashboard.html', 1500);
      })
      .catch(err => {
        showToast(err.message, 'error');
        setButtonLoading(btn, false);
      });
    });
  }

  /* ══════════════════════════════════════════════════
     VENDOR REGISTER PAGE — Multi-step form
  ══════════════════════════════════════════════════ */
  const regForm = document.getElementById('vendor-reg-form');
  if (regForm) {
    let currentStep = 1;
    const totalSteps = 3;

    const steps = {
      1: document.getElementById('step-1'),
      2: document.getElementById('step-2'),
      3: document.getElementById('step-3'),
    };

    showStep(currentStep);

    /* Step navigation */
    document.getElementById('next-1')?.addEventListener('click', () => {
      if (validateStep1()) { currentStep = 2; showStep(2); }
    });

    document.getElementById('next-2')?.addEventListener('click', () => {
      if (validateStep2()) { currentStep = 3; showStep(3); }
    });

    document.getElementById('back-2')?.addEventListener('click', () => {
      currentStep = 1; showStep(1);
    });

    document.getElementById('back-3')?.addEventListener('click', () => {
      currentStep = 2; showStep(2);
    });

    /* Final submit */
    regForm.addEventListener('submit', e => {
      e.preventDefault();
      if (!validateStep3()) return;

      const btn = regForm.querySelector('[type="submit"]');
      
      const certFile = document.getElementById('vr-cert').files[0];
      if (!certFile) {
        showToast('Please upload your Service Certificate', 'warning');
        return;
      }

      setButtonLoading(btn, true);

      const formData = new FormData();
      formData.append('fullName', document.getElementById('vr-name').value.trim());
      formData.append('businessName', document.getElementById('vr-business').value.trim());
      formData.append('email', document.getElementById('vr-email').value.trim());
      formData.append('phone', document.getElementById('vr-phone').value.trim());
      formData.append('gstNumber', document.getElementById('vr-gst').value.trim().toUpperCase());
      formData.append('panCard', document.getElementById('vr-pan').value.trim().toUpperCase());
      formData.append('aadhaarCard', document.getElementById('vr-aadhaar').value.replace(/\s/g, ''));
      formData.append('password', document.getElementById('vr-pw').value);
      formData.append('serviceCertificate', certFile);

      fetch('http://localhost:8000/api/vendor/register', {
        method: 'POST',
        body: formData
      })
      .then(res => {
        if (!res.ok) {
          return res.json().then(err => { throw new Error(err.detail || 'Registration failed'); });
        }
        return res.json();
      })
      .then(() => {
        showToast('Registration submitted! Awaiting admin verification.', 'success', 4000);
        setTimeout(() => window.location.href = 'vendor-login.html', 2000);
      })
      .catch(err => {
        showToast(err.message, 'error');
        setButtonLoading(btn, false);
      });
    });

    /* ─── Step Validators ─────────────────────────── */
    function validateStep1() {
      let ok = true;

      const name = document.getElementById('vr-name');
      if (!name.value.trim() || name.value.trim().length < 2) {
        showFieldError(name, 'Full name must be at least 2 characters'); ok = false;
      } else clearFieldError(name);

      const email = document.getElementById('vr-email');
      if (!validateEmail(email.value.trim())) {
        showFieldError(email, 'Enter a valid email address'); ok = false;
      } else clearFieldError(email);

      const phone = document.getElementById('vr-phone');
      if (!validatePhone(phone.value.trim())) {
        showFieldError(phone, 'Enter a valid 10-digit Indian mobile number'); ok = false;
      } else clearFieldError(phone);

      const biz = document.getElementById('vr-business');
      if (!biz.value.trim()) {
        showFieldError(biz, 'Business name is required'); ok = false;
      } else clearFieldError(biz);

      return ok;
    }

    function validateStep2() {
      let ok = true;

      const gst = document.getElementById('vr-gst');
      if (!validateGST(gst.value.trim())) {
        showFieldError(gst, 'Enter a valid 15-character GST number'); ok = false;
      } else clearFieldError(gst);

      const pan = document.getElementById('vr-pan');
      if (!validatePAN(pan.value.trim())) {
        showFieldError(pan, 'Enter a valid PAN (e.g. ABCDE1234F)'); ok = false;
      } else clearFieldError(pan);

      const aadhaar = document.getElementById('vr-aadhaar');
      if (!validateAadhaar(aadhaar.value)) {
        showFieldError(aadhaar, 'Aadhaar must be a 12-digit number'); ok = false;
      } else clearFieldError(aadhaar);

      return ok;
    }

    function validateStep3() {
      let ok = true;

      const pw = document.getElementById('vr-pw').value;
      const pwEl = document.getElementById('vr-pw');
      if (pw.length < 8) {
        showFieldError(pwEl, 'Password must be at least 8 characters'); ok = false;
      } else clearFieldError(pwEl);

      const cpw = document.getElementById('vr-cpw').value;
      const cpwEl = document.getElementById('vr-cpw');
      if (cpw !== pw) {
        showFieldError(cpwEl, 'Passwords do not match'); ok = false;
      } else clearFieldError(cpwEl);

      const terms = document.getElementById('vr-terms');
      if (terms && !terms.checked) {
        showToast('Please accept the terms and conditions', 'warning');
        ok = false;
      }

      return ok;
    }

    /* ─── Show/hide steps ─────────────────────────── */
    function showStep(n) {
      Object.values(steps).forEach(s => s?.classList.add('d-none'));
      steps[n]?.classList.remove('d-none');

      // Update step indicators
      for (let i = 1; i <= totalSteps; i++) {
        const el = document.getElementById(`step-indicator-${i}`);
        if (!el) continue;
        el.classList.remove('active', 'done');
        if (i < n)      el.classList.add('done');
        else if (i === n) el.classList.add('active');
      }

      // Update step counter text
      const counter = document.getElementById('step-counter');
      if (counter) counter.textContent = `Step ${n} of ${totalSteps}`;
    }
  }

  /* ══════════════════════════════════════════════════
     VENDOR DASHBOARD PAGE
  ══════════════════════════════════════════════════ */
  const vendorDashboard = document.getElementById('vendor-dashboard-root');
  if (vendorDashboard) {
    const session = requireSession('vendor', 'vendor-login.html');

    // Fetch latest vendor data from backend
    fetch(`http://localhost:8000/api/vendor/profile?token=${session.token}`)
      .then(res => {
        if (!res.ok) throw new Error('Session expired');
        return res.json();
      })
      .then(vendor => {
        // Populate info
        setText('vd-name',          vendor.fullName);
        setText('vd-email',         vendor.email);
        setText('vd-phone',         vendor.phone);
        setText('vd-business',      vendor.businessName || '—');
        setText('vd-gst',           vendor.gstNumber || '—');
        setText('vd-pan',           vendor.panCard || '—');
        setText('vd-aadhaar',       vendor.aadhaarCard ? '••••' + vendor.aadhaarCard.slice(-4) : '—');
        
        // Service certificate download / display link
        const certEl = document.getElementById('vd-cert');
        if (certEl && vendor.serviceCertificate) {
          certEl.innerHTML = `<a href="http://localhost:8000${vendor.serviceCertificate}" target="_blank" style="color:var(--clr-primary);text-decoration:underline;">View Uploaded Certificate</a>`;
        } else if (certEl) {
          certEl.textContent = '—';
        }

        setText('vd-date',          formatDate(vendor.createdAt));
        setText('vd-avatar-letter', vendor.fullName?.[0]?.toUpperCase() || 'V');

        const statusEl = document.getElementById('vd-status');
        if (statusEl) statusEl.innerHTML = statusBadge(vendor.status);

        // Status message banner
        const bannerEl = document.getElementById('vd-status-banner');
        if (bannerEl) {
          const banners = {
            pending:  { msg: '⏳ Your account is under review. Admin will verify your documents shortly.', cls: 'badge-warning' },
            verified: { msg: '✅ Your account is verified! You can now access all services.', cls: 'badge-success' },
            rejected: { msg: '❌ Your verification was rejected. Please contact support.', cls: 'badge-danger' },
          };
          const b = banners[vendor.status] || banners.pending;
          bannerEl.textContent = b.msg;
          bannerEl.style.cssText = `
            padding:14px 20px;border-radius:10px;font-size:.88rem;margin-bottom:24px;
            background:var(--bg-card);border:1px solid var(--border-glass);color:var(--text-secondary);
          `;
        }
      })
      .catch(err => {
        showToast(err.message, 'error');
        clearSession();
        setTimeout(() => window.location.href = 'vendor-login.html', 1500);
      });

    document.getElementById('vd-logout')?.addEventListener('click', () => {
      clearSession();
      window.location.href = 'vendor-login.html';
    });
  }

  /* ─── Helpers ─────────────────────────────────────── */
  function setText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }
});
