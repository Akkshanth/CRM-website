/* ==========================================================================
   NEXORA CRM — script.js
   Vanilla JS only. No frameworks, no external libraries.
   ========================================================================== */
(function () {
  'use strict';

  /* ------------------------------------------------------------------
     0. MOCK DATA
     ------------------------------------------------------------------ */
  const FIRST_NAMES = ['Ava','Liam','Noah','Emma','Sofia','Ethan','Maya','Leo','Zara','Kai','Nina','Omar','Priya','Jonas','Lucia','Marcus','Elena','Yusuf','Grace','Diego','Ines','Felix','Amara','Theo','Chloe','Rui','Sana','Victor','Aisha','Hugo'];
  const LAST_NAMES = ['Bennett','Cho','Diaz','Ellison','Farah','Garrett','Huang','Ibarra','Jansen','Kowalski','Lindqvist','Mercer','Nakamura','Ortega','Pereira','Quintero','Reyes','Sato','Thorne','Ueda','Vance','Whitfield','Xu','Yilmaz','Zimmer'];
  const COMPANIES = ['Northwind Labs','Vertex Systems','Cobalt & Co','Brightline Media','Solace Analytics','Fern Studio','Anchor Point','Lumen Robotics','Harbor Digital','Cinder Works','Meridian Foods','Kestrel Finance','Willow Health','Pixel Forge','Basecamp Retail','Orbital Freight','Sable Interiors','Junction Travel','Aurora Biotech','Redwood Legal'];
  const PRODUCTS = ['Growth Plan','Team Workspace','Pro Seats (x5)','Enterprise Bundle','Onboarding Package','API Add-on','Priority Support','Analytics Suite','Custom Integration','Starter Kit'];
  const STATUSES_CUSTOMER = ['Active','Active','Active','Pending','Inactive'];
  const STATUSES_ORDER = ['Completed','Processing','Pending','Cancelled'];
  const AVATAR_COLORS = ['#6D5DF6','#10B981','#F59E0B','#3B82F6','#EC4899','#14B8A6','#F97316','#8B5CF6'];

  function seededRandom(seed) {
    let s = seed;
    return function () {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
  }
  const rand = seededRandom(42);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const randInt = (min, max) => Math.floor(rand() * (max - min + 1)) + min;

  function initials(name) {
    return name.split(' ').map(p => p[0]).join('').slice(0, 2).toUpperCase();
  }

  function randomDate(daysBack) {
    const d = new Date();
    d.setDate(d.getDate() - randInt(0, daysBack));
    return d;
  }

  function formatDate(date) {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function timeAgo(date) {
    const diff = Math.floor((Date.now() - date.getTime()) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
    if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
    return Math.floor(diff / 86400) + 'd ago';
  }

  function currency(n) {
    return '$' + Math.round(n).toLocaleString('en-US');
  }

  // Build customers
  let customers = [];
  (function seedCustomers() {
    const usedNames = new Set();
    for (let i = 1; i <= 42; i++) {
      let name;
      do { name = pick(FIRST_NAMES) + ' ' + pick(LAST_NAMES); } while (usedNames.has(name));
      usedNames.add(name);
      const company = pick(COMPANIES);
      customers.push({
        id: 'CU-' + (1000 + i),
        name,
        email: name.toLowerCase().replace(' ', '.') + '@' + company.toLowerCase().replace(/[^a-z]/g, '').slice(0, 8) + '.com',
        company,
        value: randInt(800, 48000),
        status: pick(STATUSES_CUSTOMER),
        joined: randomDate(720),
        color: pick(AVATAR_COLORS)
      });
    }
  })();

  // Build orders
  let orders = [];
  (function seedOrders() {
    for (let i = 1; i <= 58; i++) {
      const cust = pick(customers);
      orders.push({
        id: 'ORD-' + (5000 + i),
        customerId: cust.id,
        customer: cust.name,
        color: cust.color,
        product: pick(PRODUCTS),
        amount: randInt(120, 9800),
        status: pick(STATUSES_ORDER),
        date: randomDate(180)
      });
    }
  })();

  /* ------------------------------------------------------------------
     1. STATE
     ------------------------------------------------------------------ */
  const state = {
    theme: localStorage.getItem('nexora-theme') || 'dark',
    compact: localStorage.getItem('nexora-compact') === 'true',
    customer: { search: '', status: 'all', sortKey: 'joined', sortDir: 'desc', page: 1, pageSize: 8 },
    order: { search: '', status: 'all', sort: 'date-desc', page: 1, pageSize: 8 },
    editingCustomerId: null,
    editingOrderId: null,
    pendingDelete: null // { type, id }
  };

  /* ------------------------------------------------------------------
     2. THEME
     ------------------------------------------------------------------ */
  function applyTheme(theme) {
    document.body.classList.toggle('light-mode', theme === 'light');
    const sw = document.getElementById('darkModeSwitch');
    if (sw) sw.setAttribute('aria-checked', theme === 'dark' ? 'true' : 'false');
    if (sw) sw.classList.toggle('is-on', theme === 'dark');
  }
  applyTheme(state.theme);

  function setTheme(theme) {
    state.theme = theme;
    localStorage.setItem('nexora-theme', theme);
    applyTheme(theme);
  }

  /* ------------------------------------------------------------------
     3. LOADER / SKELETON
     ------------------------------------------------------------------ */
  window.addEventListener('load', () => {
    setTimeout(() => {
      document.getElementById('loader').classList.add('hidden');
    }, 700);
  });

  /* ------------------------------------------------------------------
     4. SIDEBAR + NAVIGATION
     ------------------------------------------------------------------ */
  const appEl = document.getElementById('app');
  const sidebarCollapseBtn = document.getElementById('sidebarCollapse');
  const menuToggleBtn = document.getElementById('menuToggle');
  const sidebarScrim = document.getElementById('sidebarScrim');
  const navItems = document.querySelectorAll('.nav-item[data-section]');
  const views = document.querySelectorAll('.view');

  function setCompact(on) {
    appEl.classList.toggle('collapsed', on);
    state.compact = on;
    localStorage.setItem('nexora-compact', on);
    const sw = document.getElementById('compactSwitch');
    if (sw) { sw.classList.toggle('is-on', on); sw.setAttribute('aria-checked', on); }
  }
  setCompact(state.compact);

  sidebarCollapseBtn.addEventListener('click', () => setCompact(!appEl.classList.contains('collapsed')));
  menuToggleBtn.addEventListener('click', () => appEl.classList.toggle('nav-open'));
  sidebarScrim.addEventListener('click', () => appEl.classList.remove('nav-open'));

  function showSection(id, { updateHash = true } = {}) {
    views.forEach(v => v.classList.toggle('active', v.id === id));
    navItems.forEach(n => n.classList.toggle('active', n.dataset.section === id));
    if (updateHash) history.replaceState(null, '', '#' + id);
    appEl.classList.remove('nav-open');
    document.querySelector('.main').scrollTo({ top: 0, behavior: 'smooth' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  navItems.forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      showSection(item.dataset.section);
    });
  });

  document.querySelectorAll('a[href^="#"]').forEach(a => {
    if (a.classList.contains('nav-item')) return;
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href').slice(1);
      if (document.getElementById(id) && document.getElementById(id).classList.contains('view')) {
        e.preventDefault();
        showSection(id);
      }
    });
  });

  document.querySelectorAll('[data-action]').forEach(btn => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.action;
      if (action === 'new-customer') openCustomerModal();
      if (action === 'new-order') openOrderModal();
      if (action === 'goto-settings') showSection('settings');
      if (action === 'export') exportReport();
    });
  });

  // initial section from hash
  const initialHash = location.hash.slice(1);
  if (initialHash && document.getElementById(initialHash)?.classList.contains('view')) {
    showSection(initialHash, { updateHash: false });
  }

  function exportReport() {
    const rows = [['Metric', 'Value'], ['Total Revenue', '$482,940'], ['Active Customers', customers.length], ['Total Orders', orders.length]];
    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'nexora-report.csv'; a.click();
    URL.revokeObjectURL(url);
    showToast('success', 'Report exported as CSV.');
  }

  /* ------------------------------------------------------------------
     5. LIVE CLOCK
     ------------------------------------------------------------------ */
  function tickClock() {
    const now = new Date();
    document.getElementById('topDate').textContent = now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    document.getElementById('topTime').textContent = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }
  tickClock();
  setInterval(tickClock, 1000);

  /* ------------------------------------------------------------------
     6. TOP BAR: theme toggle, notifications, profile
     ------------------------------------------------------------------ */
  document.getElementById('themeToggleQuick').addEventListener('click', () => {
    setTheme(state.theme === 'dark' ? 'light' : 'dark');
  });

  function closeAllPanels(except) {
    document.querySelectorAll('.notif-panel, .profile-panel').forEach(p => {
      if (p !== except) { p.classList.remove('open'); }
    });
  }

  const notifBtn = document.getElementById('notifBtn');
  const notifPanel = document.getElementById('notifPanel');
  notifBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    closeAllPanels(notifPanel);
    notifPanel.classList.toggle('open');
    notifBtn.setAttribute('aria-expanded', notifPanel.classList.contains('open'));
  });

  const profileBtn = document.getElementById('profileBtn');
  const profilePanel = document.getElementById('profilePanel');
  profileBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    closeAllPanels(profilePanel);
    profilePanel.classList.toggle('open');
    profileBtn.setAttribute('aria-expanded', profilePanel.classList.contains('open'));
  });

  document.addEventListener('click', () => closeAllPanels());
  document.getElementById('profilePanel').addEventListener('click', e => e.stopPropagation());
  document.getElementById('notifPanel').addEventListener('click', e => e.stopPropagation());

  ['logoutBtn', 'profileLogout'].forEach(id => {
    document.getElementById(id).addEventListener('click', () => {
      showToast('info', 'Signed out. (Demo only — nothing left this device.)');
      closeAllPanels();
    });
  });

  // notifications data
  const NOTIFS = [
    { title: 'New customer', text: 'Priya Jansen just signed up for the Growth Plan.', time: 6, read: false },
    { title: 'Payment received', text: 'Invoice #5041 was paid — $2,400.', time: 45, read: false },
    { title: 'SLA warning', text: 'Ticket #882 is approaching its response deadline.', time: 130, read: false },
    { title: 'Order cancelled', text: 'Order ORD-5032 was cancelled by the customer.', time: 320, read: true },
    { title: 'Weekly digest', text: 'Your workspace summary for last week is ready.', time: 1400, read: true }
  ];
  function renderNotifs() {
    const list = document.getElementById('notifList');
    list.innerHTML = NOTIFS.map(n => `
      <div class="notif-item ${n.read ? 'read' : ''}">
        <span class="notif-dot"></span>
        <div class="notif-text">
          <p><b>${n.title}</b> — ${n.text}</p>
          <span class="notif-time">${n.time < 60 ? n.time + 'm ago' : Math.floor(n.time / 60) + 'h ago'}</span>
        </div>
      </div>`).join('');
  }
  renderNotifs();
  document.getElementById('clearNotifs').addEventListener('click', () => {
    NOTIFS.forEach(n => n.read = true);
    renderNotifs();
    showToast('info', 'All notifications marked as read.');
  });

  /* ------------------------------------------------------------------
     7. RIPPLE EFFECT
     ------------------------------------------------------------------ */
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn, .quick-action, .pagination button, .icon-btn, .seg-btn');
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const ripple = document.createElement('span');
    const size = Math.max(rect.width, rect.height);
    ripple.className = 'ripple';
    ripple.style.width = ripple.style.height = size + 'px';
    ripple.style.left = (e.clientX - rect.left - size / 2) + 'px';
    ripple.style.top = (e.clientY - rect.top - size / 2) + 'px';
    btn.style.position = btn.style.position || 'relative';
    btn.appendChild(ripple);
    setTimeout(() => ripple.remove(), 650);
  });

  /* ------------------------------------------------------------------
     8. TOASTS
     ------------------------------------------------------------------ */
  const ICONS = {
    success: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none"><path d="M20 6L9 17l-5-5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    error: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    info: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none"><path d="M12 8h.01M11 12h1v5h1" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/></svg>'
  };
  function showToast(type, message) {
    const stack = document.getElementById('toastStack');
    const toast = document.createElement('div');
    toast.className = 'toast ' + type;
    toast.innerHTML = `<span class="toast-icon">${ICONS[type] || ICONS.info}</span><span class="toast-text">${message}</span>`;
    stack.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('leaving');
      setTimeout(() => toast.remove(), 320);
    }, 3600);
  }

  /* ------------------------------------------------------------------
     9. MODALS
     ------------------------------------------------------------------ */
  function openModal(id) {
    const el = document.getElementById(id);
    el.classList.add('open');
    el.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  function closeModal(id) {
    const el = document.getElementById(id);
    el.classList.remove('open');
    el.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }
  document.querySelectorAll('[data-close-modal]').forEach(btn => {
    btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
  });
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeModal(overlay.id);
    });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-overlay.open').forEach(m => closeModal(m.id));
    }
  });

  /* ------------------------------------------------------------------
     10. ANIMATED COUNTERS
     ------------------------------------------------------------------ */
  function animateCounter(el) {
    const target = parseFloat(el.dataset.target);
    const decimals = parseInt(el.dataset.decimals || '0', 10);
    const prefix = el.dataset.prefix || '';
    const suffix = el.dataset.suffix || '';
    const duration = 1400;
    const start = performance.now();
    function frame(now) {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const val = target * eased;
      el.textContent = prefix + val.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix;
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateCounter(entry.target);
        counterObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.4 });
  document.querySelectorAll('[data-counter]').forEach(el => counterObserver.observe(el));

  /* ------------------------------------------------------------------
     11. DASHBOARD WIDGETS: bars, ring, timeline, transactions
     ------------------------------------------------------------------ */
  const MONTHS_7 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'];
  const SALES_DATA = { 7: [62, 71, 58, 80, 74, 90, 100], 30: [55, 60, 58, 63, 70, 68, 75, 80, 77, 85, 90, 100], 365: [40, 45, 50, 48, 55, 60, 58, 65, 70, 75, 80, 100] };

  function renderBars(range) {
    const container = document.getElementById('barsChart');
    const data = SALES_DATA[range] || SALES_DATA[7];
    const labels = range == 7 ? MONTHS_7 : data.map((_, i) => 'W' + (i + 1));
    container.innerHTML = data.map((v) => `
      <div class="bar-col">
        <div class="bar-track"><div class="bar-fill" style="height:${v}%"></div></div>
        <span>${labels[data.indexOf(v)] || ''}</span>
      </div>`).join('');
    requestAnimationFrame(() => {
      container.querySelectorAll('.bar-fill').forEach(el => {
        const h = el.style.height;
        el.style.height = '100%';
        el.style.transform = 'scaleY(1)';
        el.style.setProperty('height', h);
      });
    });
    // trigger transition
    setTimeout(() => {
      container.querySelectorAll('.bar-fill').forEach(el => { el.style.transform = 'scaleY(1)'; });
    }, 50);
  }
  renderBars(7);
  document.querySelectorAll('#salesRange .seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#salesRange .seg-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderBars(btn.dataset.range);
    });
  });

  // Progress ring
  function renderRing() {
    const pct = 68.8;
    const circle = document.getElementById('ringValue');
    const circumference = 2 * Math.PI * 68;
    circle.style.strokeDasharray = circumference;
    circle.style.strokeDashoffset = circumference;
    requestAnimationFrame(() => {
      const offset = circumference - (pct / 100) * circumference;
      circle.style.strokeDashoffset = offset;
    });
    let cur = 0;
    const target = Math.round(pct);
    const timer = setInterval(() => {
      cur += 2;
      if (cur >= target) { cur = target; clearInterval(timer); }
      document.getElementById('ringNum').textContent = cur + '%';
    }, 20);
  }
  renderRing();

  // Timeline
  const TIMELINE = [
    { title: 'Deal closed: Northwind Labs', sub: 'Marcus moved the deal to Won — $12,400', time: 8 },
    { title: 'New order created', sub: 'Sofia Garrett purchased the Enterprise Bundle', time: 42 },
    { title: 'Support ticket resolved', sub: 'Ticket #874 closed by the success team', time: 95 },
    { title: 'Customer status changed', sub: 'Ines Vance moved from Pending to Active', time: 210 },
    { title: 'Invoice sent', sub: 'Invoice #5044 sent to Kestrel Finance', time: 340 },
    { title: 'New signup', sub: 'Yusuf Thorne joined via the referral link', time: 520 }
  ];
  document.getElementById('timelineList').innerHTML = TIMELINE.map(t => `
    <li>
      <p class="tl-title">${t.title}</p>
      <p class="tl-sub">${t.sub}</p>
      <span class="tl-time">${t.time < 60 ? t.time + 'm ago' : Math.floor(t.time / 60) + 'h ago'}</span>
    </li>`).join('');

  // Recent transactions (from orders, completed, newest)
  function renderTransactions() {
    const recent = [...orders].filter(o => o.status === 'Completed').sort((a, b) => b.date - a.date).slice(0, 6);
    document.getElementById('txnList').innerHTML = recent.map(o => `
      <div class="txn-row">
        <span class="txn-avatar" style="background:${o.color}">${initials(o.customer)}</span>
        <span class="txn-meta">
          <span class="txn-name">${o.customer}</span>
          <span class="txn-sub">${o.product}</span>
        </span>
        <span class="txn-amount up">+${currency(o.amount)}</span>
      </div>`).join('');
  }
  renderTransactions();

  requestAnimationFrame(() => {
    document.querySelectorAll('.progress-track span').forEach(el => { el.style.transform = 'scaleX(1)'; });
  });

  /* ------------------------------------------------------------------
     12. ANALYTICS: channel bars + donut
     ------------------------------------------------------------------ */
  const CHANNELS = [
    { name: 'Direct sales', pct: 38, color: 'var(--accent-2)' },
    { name: 'Self-serve', pct: 27, color: 'var(--success)' },
    { name: 'Partnerships', pct: 19, color: 'var(--warning)' },
    { name: 'Marketplace', pct: 11, color: '#3B82F6' },
    { name: 'Other', pct: 5, color: '#F87171' }
  ];
  document.getElementById('channelBars').innerHTML = CHANNELS.map(c => `
    <div class="channel-row">
      <span>${c.name}</span>
      <div class="channel-track"><div class="channel-fill" style="background:${c.color}; width:${c.pct}%"></div></div>
      <b>${c.pct}%</b>
    </div>`).join('');
  setTimeout(() => {
    document.querySelectorAll('.channel-fill').forEach(el => el.style.transform = 'scaleX(1)');
  }, 80);

  function renderDonut() {
    const counts = { Active: 0, Pending: 0, Inactive: 0 };
    customers.forEach(c => counts[c.status]++);
    const total = customers.length;
    const colors = { Active: 'var(--success)', Pending: 'var(--warning)', Inactive: '#F87171' };
    const svgNS = 'http://www.w3.org/2000/svg';
    const donut = document.getElementById('healthDonut');
    donut.innerHTML = '';
    const r = 62, cx = 80, cy = 80, circumference = 2 * Math.PI * r;
    let offsetAcc = 0;
    Object.keys(counts).forEach(key => {
      const pct = counts[key] / total;
      const circle = document.createElementNS(svgNS, 'circle');
      circle.setAttribute('cx', cx); circle.setAttribute('cy', cy); circle.setAttribute('r', r);
      circle.setAttribute('fill', 'none');
      circle.setAttribute('stroke', colors[key]);
      circle.setAttribute('stroke-width', '20');
      circle.setAttribute('stroke-dasharray', `${pct * circumference} ${circumference}`);
      circle.setAttribute('stroke-dashoffset', -offsetAcc * circumference);
      circle.setAttribute('transform', `rotate(-90 ${cx} ${cy})`);
      circle.style.transition = 'stroke-dasharray 1s cubic-bezier(.16,.8,.24,1)';
      donut.appendChild(circle);
      offsetAcc += pct;
    });
    document.getElementById('healthLegend').innerHTML = Object.keys(counts).map(key => `
      <li><span class="sw" style="background:${colors[key]}"></span>${key}<b>${counts[key]}</b></li>`).join('');
  }
  renderDonut();

  /* ------------------------------------------------------------------
     13. CUSTOMERS TABLE
     ------------------------------------------------------------------ */
  function getFilteredCustomers() {
    let list = customers.filter(c => {
      const matchesSearch = (c.name + c.company + c.email).toLowerCase().includes(state.customer.search.toLowerCase());
      const matchesStatus = state.customer.status === 'all' || c.status === state.customer.status;
      return matchesSearch && matchesStatus;
    });
    const { sortKey, sortDir } = state.customer;
    list.sort((a, b) => {
      let av = a[sortKey], bv = b[sortKey];
      if (av instanceof Date) { av = av.getTime(); bv = bv.getTime(); }
      if (typeof av === 'string') { av = av.toLowerCase(); bv = bv.toLowerCase(); }
      if (av < bv) return sortDir === 'asc' ? -1 : 1;
      if (av > bv) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
    return list;
  }

  function renderCustomerTable() {
    const tbody = document.getElementById('customerTableBody');
    const all = getFilteredCustomers();
    const pageSize = state.customer.pageSize;
    const totalPages = Math.max(1, Math.ceil(all.length / pageSize));
    if (state.customer.page > totalPages) state.customer.page = totalPages;
    const startIdx = (state.customer.page - 1) * pageSize;
    const pageItems = all.slice(startIdx, startIdx + pageSize);

    if (pageItems.length === 0) {
      tbody.innerHTML = `<tr class="empty-row"><td colspan="6">No customers match your filters. Try a different search.</td></tr>`;
    } else {
      tbody.innerHTML = pageItems.map((c, i) => `
        <tr style="animation-delay:${i * 35}ms">
          <td>
            <div class="cell-name">
              <span class="cell-avatar" style="background:${c.color}">${initials(c.name)}</span>
              <span>${c.name}<span class="cell-sub">${c.email}</span></span>
            </div>
          </td>
          <td>${c.company}</td>
          <td class="mono">${currency(c.value)}</td>
          <td><span class="badge badge-${c.status.toLowerCase()}">${c.status}</span></td>
          <td class="mono">${formatDate(c.joined)}</td>
          <td>
            <div class="row-actions">
              <button class="edit-btn" data-id="${c.id}" aria-label="Edit ${c.name}" title="Edit">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </button>
              <button class="del-btn" data-id="${c.id}" aria-label="Delete ${c.name}" title="Delete">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M4 7h16M9 7V4h6v3m-8 0 1 13a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2l1-13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </button>
            </div>
          </td>
        </tr>`).join('');
    }

    document.getElementById('customerRange').textContent = all.length === 0 ? 'No results' :
      `Showing ${startIdx + 1}–${Math.min(startIdx + pageSize, all.length)} of ${all.length} customers`;

    renderPagination('customerPagination', state.customer.page, totalPages, (p) => {
      state.customer.page = p; renderCustomerTable();
    });

    tbody.querySelectorAll('.edit-btn').forEach(b => b.addEventListener('click', () => openCustomerModal(b.dataset.id)));
    tbody.querySelectorAll('.del-btn').forEach(b => b.addEventListener('click', () => {
      const c = customers.find(x => x.id === b.dataset.id);
      askDelete('customer', b.dataset.id, `Delete ${c.name}?`, `This will permanently remove ${c.name} and their order history.`);
    }));
  }

  function renderPagination(containerId, page, totalPages, onChange) {
    const el = document.getElementById(containerId);
    let html = `<button ${page === 1 ? 'disabled' : ''} data-p="${page - 1}" aria-label="Previous page">‹</button>`;
    const windowSize = 5;
    let startPage = Math.max(1, page - Math.floor(windowSize / 2));
    let endPage = Math.min(totalPages, startPage + windowSize - 1);
    startPage = Math.max(1, endPage - windowSize + 1);
    for (let p = startPage; p <= endPage; p++) {
      html += `<button class="${p === page ? 'active' : ''}" data-p="${p}">${p}</button>`;
    }
    html += `<button ${page === totalPages ? 'disabled' : ''} data-p="${page + 1}" aria-label="Next page">›</button>`;
    el.innerHTML = html;
    el.querySelectorAll('button:not(:disabled)').forEach(b => {
      b.addEventListener('click', () => onChange(parseInt(b.dataset.p, 10)));
    });
  }

  document.getElementById('customerSearch').addEventListener('input', (e) => {
    state.customer.search = e.target.value; state.customer.page = 1; renderCustomerTable();
  });
  document.getElementById('customerStatusFilter').addEventListener('change', (e) => {
    state.customer.status = e.target.value; state.customer.page = 1; renderCustomerTable();
  });
  document.getElementById('customerPageSize').addEventListener('change', (e) => {
    state.customer.pageSize = parseInt(e.target.value, 10); state.customer.page = 1; renderCustomerTable();
  });
  document.querySelectorAll('#customerTable thead th[data-sort]').forEach(th => {
    th.addEventListener('click', () => {
      const key = th.dataset.sort;
      if (state.customer.sortKey === key) {
        state.customer.sortDir = state.customer.sortDir === 'asc' ? 'desc' : 'asc';
      } else {
        state.customer.sortKey = key; state.customer.sortDir = 'asc';
      }
      renderCustomerTable();
    });
  });

  /* ---- Customer modal (add/edit) ---- */
  function openCustomerModal(id) {
    const form = document.getElementById('customerForm');
    form.reset();
    clearErrors(form);
    if (id) {
      const c = customers.find(x => x.id === id);
      state.editingCustomerId = id;
      document.getElementById('customerModalTitle').textContent = 'Edit customer';
      document.getElementById('customerSubmitBtn').textContent = 'Save changes';
      document.getElementById('custName').value = c.name;
      document.getElementById('custCompany').value = c.company;
      document.getElementById('custEmail').value = c.email;
      document.getElementById('custValue').value = c.value;
      document.getElementById('custStatus').value = c.status;
    } else {
      state.editingCustomerId = null;
      document.getElementById('customerModalTitle').textContent = 'Add customer';
      document.getElementById('customerSubmitBtn').textContent = 'Add customer';
    }
    openModal('customerModal');
  }

  document.getElementById('customerForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.target;
    clearErrors(form);
    const name = document.getElementById('custName').value.trim();
    const company = document.getElementById('custCompany').value.trim();
    const email = document.getElementById('custEmail').value.trim();
    const value = parseFloat(document.getElementById('custValue').value);
    const status = document.getElementById('custStatus').value;

    let valid = true;
    if (name.length < 2) { setError('custName', 'Enter the customer\'s full name.'); valid = false; }
    if (!company) { setError('custCompany', 'Company is required.'); valid = false; }
    if (!validateEmail(email)) { setError('custEmail', 'Enter a valid email address.'); valid = false; }
    if (!valid) return;

    if (state.editingCustomerId) {
      const c = customers.find(x => x.id === state.editingCustomerId);
      Object.assign(c, { name, company, email, value, status });
      showToast('success', `${name} was updated.`);
    } else {
      customers.unshift({
        id: 'CU-' + (1000 + customers.length + 1),
        name, company, email, value, status,
        joined: new Date(), color: pick(AVATAR_COLORS)
      });
      showToast('success', `${name} was added as a new customer.`);
    }
    closeModal('customerModal');
    renderCustomerTable();
    renderDonut();
    populateOrderCustomerSelect();
  });

  /* ------------------------------------------------------------------
     14. ORDERS TABLE
     ------------------------------------------------------------------ */
  function getFilteredOrders() {
    let list = orders.filter(o => {
      const matchesSearch = (o.id + o.customer).toLowerCase().includes(state.order.search.toLowerCase());
      const matchesStatus = state.order.status === 'all' || o.status === state.order.status;
      return matchesSearch && matchesStatus;
    });
    const [key, dir] = state.order.sort.split('-');
    list.sort((a, b) => {
      let av = key === 'date' ? a.date.getTime() : a.amount;
      let bv = key === 'date' ? b.date.getTime() : b.amount;
      return dir === 'asc' ? av - bv : bv - av;
    });
    return list;
  }

  function renderOrderTable() {
    const tbody = document.getElementById('orderTableBody');
    const all = getFilteredOrders();
    const pageSize = state.order.pageSize;
    const totalPages = Math.max(1, Math.ceil(all.length / pageSize));
    if (state.order.page > totalPages) state.order.page = totalPages;
    const startIdx = (state.order.page - 1) * pageSize;
    const pageItems = all.slice(startIdx, startIdx + pageSize);

    if (pageItems.length === 0) {
      tbody.innerHTML = `<tr class="empty-row"><td colspan="7">No orders match your filters. Try a different search.</td></tr>`;
    } else {
      tbody.innerHTML = pageItems.map((o, i) => `
        <tr style="animation-delay:${i * 35}ms">
          <td class="mono">${o.id}</td>
          <td>
            <div class="cell-name">
              <span class="cell-avatar" style="background:${o.color}">${initials(o.customer)}</span>
              <span>${o.customer}</span>
            </div>
          </td>
          <td>${o.product}</td>
          <td class="mono">${currency(o.amount)}</td>
          <td>
            <select class="status-select" data-id="${o.id}" aria-label="Update status for ${o.id}">
              ${STATUSES_ORDER.map(s => `<option value="${s}" ${s === o.status ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </td>
          <td class="mono">${formatDate(o.date)}</td>
          <td>
            <div class="row-actions">
              <button class="edit-btn" data-id="${o.id}" aria-label="Edit ${o.id}" title="Edit">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </button>
              <button class="del-btn" data-id="${o.id}" aria-label="Delete ${o.id}" title="Delete">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M4 7h16M9 7V4h6v3m-8 0 1 13a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2l1-13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </button>
            </div>
          </td>
        </tr>`).join('');
    }

    document.getElementById('orderRange').textContent = all.length === 0 ? 'No results' :
      `Showing ${startIdx + 1}–${Math.min(startIdx + pageSize, all.length)} of ${all.length} orders`;

    renderPagination('orderPagination', state.order.page, totalPages, (p) => {
      state.order.page = p; renderOrderTable();
    });

    tbody.querySelectorAll('.edit-btn').forEach(b => b.addEventListener('click', () => openOrderModal(b.dataset.id)));
    tbody.querySelectorAll('.del-btn').forEach(b => b.addEventListener('click', () => {
      const o = orders.find(x => x.id === b.dataset.id);
      askDelete('order', b.dataset.id, `Delete ${o.id}?`, `This will permanently remove this order for ${o.customer}.`);
    }));
    tbody.querySelectorAll('.status-select').forEach(sel => {
      sel.addEventListener('change', () => {
        const o = orders.find(x => x.id === sel.dataset.id);
        o.status = sel.value;
        showToast('success', `${o.id} marked as ${sel.value}.`);
        renderTransactions();
      });
    });
  }

  document.getElementById('orderSearch').addEventListener('input', (e) => {
    state.order.search = e.target.value; state.order.page = 1; renderOrderTable();
  });
  document.getElementById('orderStatusFilter').addEventListener('change', (e) => {
    state.order.status = e.target.value; state.order.page = 1; renderOrderTable();
  });
  document.getElementById('orderSort').addEventListener('change', (e) => {
    state.order.sort = e.target.value; renderOrderTable();
  });

  function populateOrderCustomerSelect() {
    const sel = document.getElementById('orderCustomer');
    sel.innerHTML = customers.map(c => `<option value="${c.id}">${c.name} — ${c.company}</option>`).join('');
  }
  populateOrderCustomerSelect();

  function openOrderModal(id) {
    const form = document.getElementById('orderForm');
    form.reset();
    clearErrors(form);
    populateOrderCustomerSelect();
    if (id) {
      const o = orders.find(x => x.id === id);
      state.editingOrderId = id;
      document.getElementById('orderModalTitle').textContent = 'Edit order';
      document.getElementById('orderSubmitBtn').textContent = 'Save changes';
      document.getElementById('orderCustomer').value = o.customerId;
      document.getElementById('orderProduct').value = o.product;
      document.getElementById('orderAmount').value = o.amount;
      document.getElementById('orderStatus').value = o.status;
    } else {
      state.editingOrderId = null;
      document.getElementById('orderModalTitle').textContent = 'Create order';
      document.getElementById('orderSubmitBtn').textContent = 'Create order';
    }
    openModal('orderModal');
  }

  document.getElementById('orderForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const custId = document.getElementById('orderCustomer').value;
    const product = document.getElementById('orderProduct').value.trim();
    const amount = parseFloat(document.getElementById('orderAmount').value);
    const status = document.getElementById('orderStatus').value;
    const cust = customers.find(c => c.id === custId);
    if (!product || isNaN(amount)) { showToast('error', 'Please fill in all order fields.'); return; }

    if (state.editingOrderId) {
      const o = orders.find(x => x.id === state.editingOrderId);
      Object.assign(o, { customerId: cust.id, customer: cust.name, color: cust.color, product, amount, status });
      showToast('success', `${o.id} was updated.`);
    } else {
      const newOrder = {
        id: 'ORD-' + (5000 + orders.length + 1),
        customerId: cust.id, customer: cust.name, color: cust.color,
        product, amount, status, date: new Date()
      };
      orders.unshift(newOrder);
      showToast('success', `${newOrder.id} was created for ${cust.name}.`);
    }
    closeModal('orderModal');
    renderOrderTable();
    renderTransactions();
  });

  /* ------------------------------------------------------------------
     15. DELETE CONFIRMATION
     ------------------------------------------------------------------ */
  function askDelete(type, id, title, body) {
    state.pendingDelete = { type, id };
    document.getElementById('confirmTitle').textContent = title;
    document.getElementById('confirmBody').textContent = body;
    openModal('confirmModal');
  }
  document.getElementById('confirmDeleteBtn').addEventListener('click', () => {
    if (!state.pendingDelete) return;
    const { type, id } = state.pendingDelete;
    if (type === 'customer') {
      customers = customers.filter(c => c.id !== id);
      renderCustomerTable();
      renderDonut();
      populateOrderCustomerSelect();
      showToast('success', 'Customer deleted.');
    } else if (type === 'order') {
      orders = orders.filter(o => o.id !== id);
      renderOrderTable();
      renderTransactions();
      showToast('success', 'Order deleted.');
    }
    state.pendingDelete = null;
    closeModal('confirmModal');
  });

  /* ------------------------------------------------------------------
     16. FORM VALIDATION HELPERS
     ------------------------------------------------------------------ */
  function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }
  function setError(fieldId, message) {
    const input = document.getElementById(fieldId);
    const err = document.getElementById('err-' + fieldId);
    if (input) input.classList.add('invalid');
    if (err) err.textContent = message;
  }
  function clearErrors(form) {
    form.querySelectorAll('.invalid').forEach(el => el.classList.remove('invalid'));
    form.querySelectorAll('.field-error').forEach(el => el.textContent = '');
  }

  /* ------------------------------------------------------------------
     17. SETTINGS: profile form, password strength, switches
     ------------------------------------------------------------------ */
  const profileForm = document.getElementById('profileForm');
  const pwInput = document.getElementById('fieldPassword');
  const pwConfirm = document.getElementById('fieldPasswordConfirm');

  function passwordScore(pw) {
    let score = 0;
    if (pw.length >= 8) score++;
    if (/[A-Z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    return score;
  }
  function updatePasswordStrength() {
    const pw = pwInput.value;
    const bar = document.getElementById('pwBar');
    const label = document.getElementById('pwLabel');
    if (!pw) { bar.style.width = '0%'; bar.style.background = 'transparent'; label.textContent = '—'; return; }
    const score = passwordScore(pw);
    const levels = [
      { w: '20%', c: 'var(--danger)', t: 'Weak' },
      { w: '45%', c: 'var(--danger)', t: 'Weak' },
      { w: '65%', c: 'var(--warning)', t: 'Fair' },
      { w: '85%', c: 'var(--success)', t: 'Good' },
      { w: '100%', c: 'var(--success)', t: 'Strong' }
    ];
    const lvl = levels[score];
    bar.style.width = lvl.w; bar.style.background = lvl.c; label.textContent = lvl.t;
  }
  pwInput.addEventListener('input', updatePasswordStrength);

  profileForm.addEventListener('submit', (e) => {
    e.preventDefault();
    clearErrors(profileForm);
    const name = document.getElementById('fieldName').value.trim();
    const email = document.getElementById('fieldEmail').value.trim();
    const pw = pwInput.value;
    const pwc = pwConfirm.value;
    let valid = true;

    if (name.length < 2) { setError('fieldName', 'Name must be at least 2 characters.'); valid = false; }
    if (!validateEmail(email)) { setError('fieldEmail', 'Enter a valid email address.'); valid = false; }
    if (pw && pw.length < 8) { setError('fieldPassword', 'Password must be at least 8 characters.'); valid = false; }
    if (pw && pw !== pwc) { setError('fieldPasswordConfirm', 'Passwords do not match.'); valid = false; }
    if (!valid) return;

    document.querySelector('.profile-name').textContent = name;
    document.querySelector('.avatar').textContent = initials(name);

    const successEl = document.getElementById('profileSuccess');
    successEl.classList.add('show');
    setTimeout(() => successEl.classList.remove('show'), 3000);
    showToast('success', 'Profile changes saved.');
    pwInput.value = ''; pwConfirm.value = '';
    updatePasswordStrength();
  });

  document.getElementById('resetProfile').addEventListener('click', () => {
    profileForm.reset();
    document.getElementById('fieldName').value = 'Maya Reyes';
    document.getElementById('fieldEmail').value = 'maya@nexora.io';
    clearErrors(profileForm);
    updatePasswordStrength();
    showToast('info', 'Profile form reset.');
  });

  function bindSwitch(id, onChange) {
    const el = document.getElementById(id);
    el.addEventListener('click', () => {
      const isOn = el.getAttribute('aria-checked') === 'true';
      el.setAttribute('aria-checked', String(!isOn));
      el.classList.toggle('is-on', !isOn);
      onChange(!isOn);
    });
  }
  bindSwitch('darkModeSwitch', (on) => setTheme(on ? 'dark' : 'light'));
  bindSwitch('compactSwitch', (on) => setCompact(on));
  bindSwitch('emailSwitch', (on) => showToast('info', `Email notifications ${on ? 'enabled' : 'disabled'}.`));

  /* ------------------------------------------------------------------
     18. GLOBAL SEARCH (top bar) -> jumps to matching section
     ------------------------------------------------------------------ */
  document.getElementById('globalSearch').addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const q = e.target.value.trim().toLowerCase();
    if (!q) return;
    const custMatch = customers.some(c => c.name.toLowerCase().includes(q) || c.company.toLowerCase().includes(q));
    const orderMatch = orders.some(o => o.id.toLowerCase().includes(q) || o.customer.toLowerCase().includes(q));
    if (custMatch) {
      state.customer.search = q; document.getElementById('customerSearch').value = q;
      showSection('customers'); renderCustomerTable();
    } else if (orderMatch) {
      state.order.search = q; document.getElementById('orderSearch').value = q;
      showSection('orders'); renderOrderTable();
    } else {
      showToast('info', `No matches found for "${e.target.value}".`);
    }
  });

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      document.getElementById('globalSearch').focus();
    }
  });

  /* ------------------------------------------------------------------
     19. SCROLL TO TOP + ACTIVE NAV ON SCROLL
     ------------------------------------------------------------------ */
  const scrollTopBtn = document.getElementById('scrollTop');
  window.addEventListener('scroll', () => {
    scrollTopBtn.classList.toggle('show', window.scrollY > 400);
  });
  scrollTopBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  /* ------------------------------------------------------------------
     20. INITIAL RENDER
     ------------------------------------------------------------------ */
  renderCustomerTable();
  renderOrderTable();
  updatePasswordStrength();

  // Welcome toast
  setTimeout(() => showToast('info', 'Welcome back — your workspace is up to date.'), 1000);

})();
