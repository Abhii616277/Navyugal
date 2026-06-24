/* ===================================================
   ADMIN.JS — Admin dashboard logic
   =================================================== */

document.addEventListener('DOMContentLoaded', () => {

  /* ── Auth guard ─────────────────────────────────── */
  const session = requireSession('admin', 'admin-login.html');

  // Show admin name in sidebar
  const nameEl = document.getElementById('admin-name');
  if (nameEl) nameEl.textContent = session.name || 'Administrator';

  /* ── State ──────────────────────────────────────── */
  let allVendors = [];
  let allCustomers = [];

  /* ── Tabs ───────────────────────────────────────── */
  const tabBtns   = document.querySelectorAll('.tab-btn');
  const tabPanels = document.querySelectorAll('.tab-panel');

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => b.classList.remove('active'));
      tabPanels.forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(btn.dataset.tab).classList.add('active');
      if (btn.dataset.tab === 'vendors-panel') renderVendors();
      if (btn.dataset.tab === 'customers-panel') renderCustomers();
    });
  });

  /* ── Stats ──────────────────────────────────────── */
  function updateStats() {
    setText('stat-total-vendors',    allVendors.length);
    setText('stat-verified-vendors', allVendors.filter(v => v.status === 'verified').length);
    setText('stat-total-customers',  allCustomers.length);
    setText('stat-pending',          [...allVendors, ...allCustomers].filter(u => u.status === 'pending').length);
  }

  function setText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  /* ── Load Data from Backend ─────────────────────── */
  function loadDashboardData() {
    const session = getSession();
    if (!session || !session.token) return;

    Promise.all([
      fetch(`http://localhost:8000/api/admin/vendors?token=${session.token}`).then(res => {
        if (!res.ok) throw new Error('Failed to load vendors');
        return res.json();
      }),
      fetch(`http://localhost:8000/api/admin/customers?token=${session.token}`).then(res => {
        if (!res.ok) throw new Error('Failed to load customers');
        return res.json();
      })
    ])
    .then(([vendors, customers]) => {
      allVendors = Array.isArray(vendors) ? vendors : [];
      allCustomers = Array.isArray(customers) ? customers : [];
      updateStats();
      const activeTab = document.querySelector('.tab-btn.active')?.dataset.tab;
      if (activeTab === 'vendors-panel') renderVendors();
      else if (activeTab === 'customers-panel') renderCustomers();
    })
    .catch(err => {
      showToast(err.message, 'error');
    });
  }

  /* ── Vendor Table ────────────────────────────────── */
  let vendorFilter = 'all';
  let vendorSearch = '';

  function renderVendors() {
    let vendors = [...allVendors];

    if (vendorFilter !== 'all') vendors = vendors.filter(v => v.status === vendorFilter);
    if (vendorSearch) {
      const q = vendorSearch.toLowerCase();
      vendors = vendors.filter(v =>
        v.fullName.toLowerCase().includes(q) ||
        v.email.toLowerCase().includes(q) ||
        v.businessName?.toLowerCase().includes(q)
      );
    }

    const tbody = document.getElementById('vendor-tbody');
    if (!tbody) return;

    if (vendors.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="table-empty">📭 No vendors found</td></tr>`;
      return;
    }

    tbody.innerHTML = vendors.map(v => `
      <tr id="vrow-${v.id}">
        <td>
          <div class="table-name">${escHtml(v.fullName)}</div>
          <div class="table-email">${escHtml(v.businessName || '—')}</div>
        </td>
        <td class="table-email">${escHtml(v.email)}</td>
        <td class="table-email">${escHtml(v.phone)}</td>
        <td class="table-email">${escHtml(v.gstNumber || '—')}</td>
        <td>${statusBadge(v.status)}</td>
        <td class="table-email">${formatDate(v.createdAt)}</td>
        <td>
          <div class="table-actions">
            ${v.status !== 'verified'
              ? `<button class="btn btn-success btn-sm" onclick="handleVendorAction('${v.id}','verified')">✓ Verify</button>`
              : ''}
            ${v.status !== 'rejected'
              ? `<button class="btn btn-danger btn-sm" onclick="handleVendorAction('${v.id}','rejected')">✗ Reject</button>`
              : ''}
            <button class="btn btn-secondary btn-sm" onclick="viewVendorDetail('${v.id}')">👁 View</button>
          </div>
        </td>
      </tr>
    `).join('');
  }

  window.handleVendorAction = function(id, status) {
    const session = getSession();
    fetch(`http://localhost:8000/api/admin/vendors/${id}/status?token=${session.token}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    })
    .then(res => {
      if (!res.ok) throw new Error('Failed to update vendor status');
      return res.json();
    })
    .then(() => {
      const label = status === 'verified' ? 'verified ✅' : 'rejected ❌';
      showToast(`Vendor ${label} successfully`, status === 'verified' ? 'success' : 'error');
      loadDashboardData();
    })
    .catch(err => {
      showToast(err.message, 'error');
    });
  };

  window.viewVendorDetail = function(id) {
    const v = allVendors.find(v => v.id === id);
    if (!v) return;

    const certUrl = v.serviceCertificate ? `http://localhost:8000${v.serviceCertificate}` : null;
    const certHtml = certUrl 
      ? `<a href="${certUrl}" target="_blank" style="color:var(--clr-primary);text-decoration:underline;">View Certificate</a>`
      : 'Not uploaded';

    showDetailModal('Vendor Details', [
      ['Full Name',     v.fullName],
      ['Business Name', v.businessName || '—'],
      ['Email',         v.email],
      ['Phone',         v.phone],
      ['GST Number',    v.gstNumber || '—'],
      ['PAN Card',      v.panCard || '—'],
      ['Aadhaar Card',  v.aadhaarCard ? '••••' + v.aadhaarCard.slice(-4) : '—'],
      ['Status',        v.status],
      ['Registered On', formatDate(v.createdAt)],
      ['Service Cert.', certHtml],
    ]);
  };

  /* ── Customer Table ──────────────────────────────── */
  let customerFilter = 'all';
  let customerSearch = '';

  function renderCustomers() {
    let customers = [...allCustomers];

    if (customerFilter !== 'all') customers = customers.filter(c => c.status === customerFilter);
    if (customerSearch) {
      const q = customerSearch.toLowerCase();
      customers = customers.filter(c =>
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q)
      );
    }

    const tbody = document.getElementById('customer-tbody');
    if (!tbody) return;

    if (customers.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" class="table-empty">📭 No customers found</td></tr>`;
      return;
    }

    tbody.innerHTML = customers.map(c => `
      <tr id="crow-${c.id}">
        <td>
          <div class="table-name">${escHtml(c.fullName)}</div>
        </td>
        <td class="table-email">${escHtml(c.email)}</td>
        <td class="table-email">${escHtml(c.phone)}</td>
        <td>${statusBadge(c.status)}</td>
        <td class="table-email">${formatDate(c.createdAt)}</td>
        <td>
          <div class="table-actions">
            ${c.status !== 'verified'
              ? `<button class="btn btn-success btn-sm" onclick="handleCustomerAction('${c.id}','verified')">✓ Verify</button>`
              : ''}
            ${c.status !== 'rejected'
              ? `<button class="btn btn-danger btn-sm" onclick="handleCustomerAction('${c.id}','rejected')">✗ Reject</button>`
              : ''}
          </div>
        </td>
      </tr>
    `).join('');
  }

  window.handleCustomerAction = function(id, status) {
    const session = getSession();
    fetch(`http://localhost:8000/api/admin/customers/${id}/status?token=${session.token}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    })
    .then(res => {
      if (!res.ok) throw new Error('Failed to update customer status');
      return res.json();
    })
    .then(() => {
      const label = status === 'verified' ? 'verified ✅' : 'rejected ❌';
      showToast(`Customer ${label} successfully`, status === 'verified' ? 'success' : 'error');
      loadDashboardData();
    })
    .catch(err => {
      showToast(err.message, 'error');
    });
  };

  /* ── Search & Filter wiring ──────────────────────── */
  const vendorSearchEl = document.getElementById('vendor-search');
  if (vendorSearchEl) {
    vendorSearchEl.addEventListener('input', e => { vendorSearch = e.target.value; renderVendors(); });
  }

  const vendorFilterEl = document.getElementById('vendor-filter');
  if (vendorFilterEl) {
    vendorFilterEl.addEventListener('change', e => { vendorFilter = e.target.value; renderVendors(); });
  }

  const customerSearchEl = document.getElementById('customer-search');
  if (customerSearchEl) {
    customerSearchEl.addEventListener('input', e => { customerSearch = e.target.value; renderCustomers(); });
  }

  const customerFilterEl = document.getElementById('customer-filter');
  if (customerFilterEl) {
    customerFilterEl.addEventListener('change', e => { customerFilter = e.target.value; renderCustomers(); });
  }

  /* ── Logout ──────────────────────────────────────── */
  document.getElementById('logout-btn')?.addEventListener('click', () => {
    clearSession();
    showToast('Logged out successfully', 'info', 1500);
    setTimeout(() => window.location.href = 'admin-login.html', 1600);
  });

  /* ── Detail Modal ────────────────────────────────── */
  function showDetailModal(title, rows) {
    let modal = document.getElementById('detail-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'detail-modal';
      modal.style.cssText = `
        position:fixed;inset:0;z-index:9000;display:flex;align-items:center;
        justify-content:center;background:rgba(0,0,0,0.6);
        backdrop-filter:blur(6px);padding:20px;
      `;
      document.body.appendChild(modal);
    }

    modal.innerHTML = `
      <div class="glass-card" style="max-width:520px;width:100%;padding:32px;animation:fadeInUp .3s both;max-height:85vh;overflow-y:auto;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:24px;">
          <h2 style="font-family:var(--font-head);font-size:1.2rem;font-weight:700;">${title}</h2>
          <button onclick="document.getElementById('detail-modal').remove()"
            style="background:var(--bg-card);border:1px solid var(--border-glass);color:var(--text-primary);
            padding:6px 12px;border-radius:8px;cursor:pointer;font-size:0.9rem;">✕ Close</button>
        </div>
        <div class="info-grid">
          ${rows.map(([label, val]) => `
            <div class="info-item">
              <div class="info-label">${label}</div>
              <div class="info-value">${label === 'Service Cert.' ? val : escHtml(String(val))}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
    modal.addEventListener('click', e => { if (e.target === modal) modal.remove(); });
  }

  /* ── Helpers ─────────────────────────────────────── */
  function escHtml(s) {
    return String(s)
      .replace(/&/g,'&amp;').replace(/</g,'&lt;')
      .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  /* ── Initial render ──────────────────────────────── */
  loadDashboardData();
});
