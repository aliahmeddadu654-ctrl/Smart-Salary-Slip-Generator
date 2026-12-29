(function(){
  const sess = requireRole('employee');
  const emp = Store.getEmployee(sess.empId);
  if(!emp){
    Store.clearSession();
    window.location.href = 'index.html';
    return;
  }
  document.getElementById('sideUser').innerHTML = `${emp.name}<small>${emp.id}</small>`;

  const sections = ['dashboard','slips','profile'];
  const titles = {
    dashboard: ['Overview','My Dashboard'],
    slips: ['Records','My Salary Slips'],
    profile: ['Account','My Profile']
  };

  function goto(section){
    sections.forEach(s => {
      document.getElementById('sec-' + s).style.display = (s === section) ? 'block' : 'none';
    });
    document.querySelectorAll('#sideNav button').forEach(b => {
      b.classList.toggle('active', b.dataset.section === section);
    });
    document.getElementById('pageEyebrow').textContent = titles[section][0];
    document.getElementById('pageTitle').textContent = titles[section][1];
    document.getElementById('shell').classList.remove('nav-open');
    if(section === 'dashboard') renderDashboard();
    if(section === 'slips') renderAllSlips();
    if(section === 'profile') renderProfile();
  }

  document.querySelectorAll('#sideNav button').forEach(btn => btn.addEventListener('click', () => goto(btn.dataset.section)));
  document.querySelectorAll('[data-goto]').forEach(btn => btn.addEventListener('click', () => goto(btn.dataset.goto)));
  document.getElementById('menuToggle').addEventListener('click', () => document.getElementById('shell').classList.toggle('nav-open'));
  document.getElementById('logoutBtn').addEventListener('click', () => {
    Store.clearSession();
    window.location.href = 'index.html';
  });

  function mySlips(){
    return Store.slipsForEmployee(emp.id).sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  /* ---------------- dashboard ---------------- */
  function renderDashboard(){
    const slips = mySlips();
    document.getElementById('statBasic').textContent = formatMoney(emp.basic);
    document.getElementById('statSlipCount').textContent = slips.length;
    document.getElementById('statDept').textContent = emp.department || '—';

    if(slips.length){
      document.getElementById('statLatestNet').textContent = formatMoney(slips[0].calc.netPay);
      document.getElementById('statLatestPeriod').textContent = slips[0].month + ' ' + slips[0].year;
    }else{
      document.getElementById('statLatestNet').textContent = '—';
      document.getElementById('statLatestPeriod').textContent = '';
    }

    const body = document.getElementById('recentSlipsBody');
    body.innerHTML = '';
    const recent = slips.slice(0, 6);
    document.getElementById('recentEmpty').style.display = recent.length ? 'none' : 'block';
    recent.forEach(s => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${s.month} ${s.year}</td>
        <td class="num">${formatMoney(s.calc.netPay)}</td>
        <td>${new Date(s.createdAt).toLocaleDateString('en-IN')}</td>
        <td class="row-actions"><button class="btn btn-ghost btn-sm" data-view="${s.slipId}">View</button></td>
      `;
      body.appendChild(tr);
    });
    body.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => openSlipModal(b.dataset.view)));
  }

  /* ---------------- all slips ---------------- */
  function renderAllSlips(){
    const yearSelect = document.getElementById('filterYear');
    if(!yearSelect.dataset.filled){
      const years = [...new Set(mySlips().map(s => s.year))].sort((a,b) => b - a);
      yearSelect.innerHTML = '<option value="">All years</option>' + years.map(y => `<option value="${y}">${y}</option>`).join('');
      yearSelect.dataset.filled = '1';
    }
    applySlipFilter();
  }

  function applySlipFilter(){
    const year = document.getElementById('filterYear').value;
    const slips = mySlips().filter(s => !year || String(s.year) === year);
    const body = document.getElementById('allSlipsBody');
    body.innerHTML = '';
    document.getElementById('allSlipsEmpty').style.display = slips.length ? 'none' : 'block';
    slips.forEach(s => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${s.month} ${s.year}</td>
        <td class="num">${formatMoney(s.calc.grossEarnings)}</td>
        <td class="num">${formatMoney(s.calc.totalDeductions)}</td>
        <td class="num">${formatMoney(s.calc.netPay)}</td>
        <td>${new Date(s.createdAt).toLocaleDateString('en-IN')}</td>
        <td class="row-actions">
          <button class="btn btn-ghost btn-sm" data-view="${s.slipId}">View</button>
          <button class="btn btn-outline btn-sm" data-dl="${s.slipId}">PDF</button>
        </td>
      `;
      body.appendChild(tr);
    });
    body.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => openSlipModal(b.dataset.view)));
    body.querySelectorAll('[data-dl]').forEach(b => b.addEventListener('click', () => {
      const slip = Store.getSlips().find(s => s.slipId === b.dataset.dl);
      downloadSlipPDF(slip, emp, Store.getSettings());
    }));
  }
  document.getElementById('filterYear').addEventListener('change', applySlipFilter);

  /* ---------------- profile ---------------- */
  function renderProfile(){
    document.getElementById('profileDetails').innerHTML = `
      <div class="field-row">
        <div><label>Employee ID</label><div>${emp.id}</div></div>
        <div><label>Full Name</label><div>${emp.name}</div></div>
      </div>
      <div class="field-row" style="margin-top:14px;">
        <div><label>Designation</label><div>${emp.designation || '-'}</div></div>
        <div><label>Department</label><div>${emp.department || '-'}</div></div>
      </div>
      <div class="field-row" style="margin-top:14px;">
        <div><label>Email</label><div>${emp.email || '-'}</div></div>
        <div><label>Date of Joining</label><div>${emp.joinDate || '-'}</div></div>
      </div>
      <div class="field-row" style="margin-top:14px;">
        <div><label>Bank</label><div>${emp.bank || '-'}</div></div>
        <div><label>Account No.</label><div>${emp.accountNo || '-'}</div></div>
      </div>
      <div style="margin-top:14px;"><label>PAN</label><div>${emp.panNo || '-'}</div></div>
    `;
    document.getElementById('profileSalary').innerHTML = `
      <table>
        <tbody>
          <tr><td>Basic Salary</td><td class="num">${formatMoney(emp.basic)}</td></tr>
          <tr><td>HRA</td><td class="num">${emp.hraPct}%</td></tr>
          <tr><td>DA</td><td class="num">${emp.daPct}%</td></tr>
          <tr><td>Other Allowance</td><td class="num">${formatMoney(emp.otherAllowance)}</td></tr>
          <tr><td>Provident Fund</td><td class="num">${emp.pfPct}%</td></tr>
        </tbody>
      </table>
      <p class="hint">This is your standing salary structure set by your admin. Actual monthly pay may vary with bonus and deductions — check individual slips for exact figures.</p>
    `;
  }

  /* ---------------- slip modal ---------------- */
  const slipOverlay = document.getElementById('slipOverlay');
  let slipModalCurrent = null;
  function openSlipModal(slipId){
    const slip = Store.getSlips().find(s => s.slipId === slipId);
    if(!slip) return;
    document.getElementById('slipModalBody').innerHTML = renderSlipHTML(slip, emp, Store.getSettings());
    slipModalCurrent = slip;
    slipOverlay.classList.add('show');
  }
  document.querySelectorAll('[data-close-slip]').forEach(b => b.addEventListener('click', () => slipOverlay.classList.remove('show')));
  document.getElementById('slipModalDownload').addEventListener('click', () => {
    if(!slipModalCurrent) return;
    downloadSlipPDF(slipModalCurrent, emp, Store.getSettings());
  });

  goto('dashboard');
})();
