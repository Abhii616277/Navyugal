/* ===================================================
   AUTH.JS — Shared localStorage helpers
   =================================================== */

const DB = {
  VENDORS:   'nv_vendors',
  CUSTOMERS: 'nv_customers',
  SESSION:   'nv_session',
};

/* ── Generic helpers ──────────────────────────────── */
function dbGet(key) {
  try { return JSON.parse(localStorage.getItem(key)) || []; } catch { return []; }
}

function dbSet(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

/* ── Vendors ──────────────────────────────────────── */
function getAllVendors()        { return dbGet(DB.VENDORS); }
function saveAllVendors(list)  { dbSet(DB.VENDORS, list); }

function addVendor(vendor) {
  const list = getAllVendors();
  vendor.id         = 'V' + Date.now();
  vendor.status     = 'pending';   // pending | verified | rejected
  vendor.createdAt  = new Date().toISOString();
  list.push(vendor);
  saveAllVendors(list);
  return vendor;
}

function findVendorByEmail(email) {
  return getAllVendors().find(v => v.email.toLowerCase() === email.toLowerCase());
}

function updateVendorStatus(id, status) {
  const list = getAllVendors().map(v => v.id === id ? { ...v, status } : v);
  saveAllVendors(list);
}

/* ── Customers ────────────────────────────────────── */
function getAllCustomers()       { return dbGet(DB.CUSTOMERS); }
function saveAllCustomers(list) { dbSet(DB.CUSTOMERS, list); }

function addCustomer(customer) {
  const list = getAllCustomers();
  customer.id        = 'C' + Date.now();
  customer.status    = 'pending';  // pending | verified | rejected
  customer.createdAt = new Date().toISOString();
  list.push(customer);
  saveAllCustomers(list);
  return customer;
}

function findCustomerByEmail(email) {
  return getAllCustomers().find(c => c.email.toLowerCase() === email.toLowerCase());
}

function updateCustomerStatus(id, status) {
  const list = getAllCustomers().map(c => c.id === id ? { ...c, status } : c);
  saveAllCustomers(list);
}

/* ── Session ──────────────────────────────────────── */
function setSession(data) { localStorage.setItem(DB.SESSION, JSON.stringify(data)); }
function getSession()     {
  try { return JSON.parse(localStorage.getItem(DB.SESSION)); } catch { return null; }
}
function clearSession()   { localStorage.removeItem(DB.SESSION); }

function requireSession(role, redirectTo) {
  const session = getSession();
  if (!session || session.role !== role) {
    window.location.href = redirectTo;
  }
  return session;
}

/* ── Toast ────────────────────────────────────────── */
function showToast(message, type = 'info', duration = 3500) {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <span class="toast-icon">${icons[type] || icons.info}</span>
    <span class="toast-text">${message}</span>
  `;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('removing');
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

/* ── Password hashing (simple, for demo) ───────────── */
function hashPassword(pw) {
  // Very simple hash — in production use bcrypt via backend
  let hash = 0;
  for (let i = 0; i < pw.length; i++) {
    const char = pw.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return 'h_' + Math.abs(hash).toString(36);
}

/* ── Form validation helpers ───────────────────────── */
function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validatePhone(phone) {
  return /^[6-9]\d{9}$/.test(phone.replace(/\s/g, ''));
}

function validateGST(gst) {
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(gst.toUpperCase());
}

function validatePAN(pan) {
  return /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(pan.toUpperCase());
}

function validateAadhaar(aadhaar) {
  return /^\d{12}$/.test(aadhaar.replace(/\s/g, ''));
}

/* ── Set button loading state ─────────────────────── */
function setButtonLoading(btn, loading, text = '') {
  if (loading) {
    btn.dataset.originalText = btn.innerHTML;
    btn.innerHTML = `<span class="spinner"></span> Processing...`;
    btn.disabled = true;
  } else {
    btn.innerHTML = btn.dataset.originalText || text;
    btn.disabled = false;
  }
}

/* ── Format date ──────────────────────────────────── */
function formatDate(isoStr) {
  if (!isoStr) return '—';
  return new Date(isoStr).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric'
  });
}

/* ── Status badge HTML ─────────────────────────────── */
function statusBadge(status) {
  const map = {
    pending:  { cls: 'badge-warning', icon: '⏳', label: 'Pending' },
    verified: { cls: 'badge-success', icon: '✓',  label: 'Verified' },
    rejected: { cls: 'badge-danger',  icon: '✗',  label: 'Rejected' },
  };
  const s = map[status] || map.pending;
  return `<span class="badge ${s.cls}">${s.icon} ${s.label}</span>`;
}

/* ── Show/hide field error ──────────────────────────── */
function showFieldError(inputEl, message) {
  inputEl.classList.add('is-invalid');
  const err = inputEl.closest('.form-group')?.querySelector('.form-error');
  if (err) { err.textContent = message; err.classList.add('show'); }
}

function clearFieldError(inputEl) {
  inputEl.classList.remove('is-invalid');
  const err = inputEl.closest('.form-group')?.querySelector('.form-error');
  if (err) { err.classList.remove('show'); }
}

/* ── Password toggle ────────────────────────────────── */
function initPasswordToggles() {
  document.querySelectorAll('.toggle-pw').forEach(btn => {
    btn.addEventListener('click', () => {
      const input = btn.previousElementSibling || btn.closest('.input-with-eye').querySelector('input');
      const isText = input.type === 'text';
      input.type = isText ? 'password' : 'text';
      btn.textContent = isText ? '👁️' : '🙈';
    });
  });
}

/* ── File upload display ────────────────────────────── */
function initFileUploads() {
  document.querySelectorAll('.file-upload-wrapper input[type="file"]').forEach(input => {
    input.addEventListener('change', () => {
      const nameEl = input.closest('.file-upload-wrapper').querySelector('.file-name');
      if (nameEl) {
        nameEl.textContent = input.files[0]?.name || '';
      }
    });
  });
}

/* Export globals (no module system needed for plain HTML) */
// All functions are global-scope accessible via script tag
