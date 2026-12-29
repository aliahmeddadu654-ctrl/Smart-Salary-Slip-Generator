(function(){
  const sess = requireRole('admin');
  document.getElementById('sideUser').innerHTML = `${sess.name}<small>Signed in</small>`;

  /* ---------------- navigation ---------------- */
  const sections = ['dashboard','employees','generate','history','settings'];
  const titles = {
    dashboard: ['Overview','Dashboard'],
    employees: ['People','Employees'],
    generate: ['Payroll','Generate Salary'],
    history: ['Records','Salary History'],
    settings: ['Preferences','Settings']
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
    if(section === 'employees') renderEmployees();
    if(section === 'generate') renderGenerateForm();
    if(section === 'history') renderHistory();
    if(section === 'settings') renderSettings();
  }

  document.querySelectorAll('#sideNav button').forEach(btn => {
    btn.addEventListener('click', () => goto(btn.dataset.section));
  });
  document.querySelectorAll('[data-goto]').forEach(btn => {
    btn.addEventListener('click', () => goto(btn.dataset.goto));
  });
  document.getElementById('menuToggle').addEventListener('click', () => {
    document.getElementById('shell').classList.toggle('nav-open');
  });
  document.getElementById('logoutBtn').addEventListener('click', () => {
    Store.clearSession();
    window.location.href = 'index.html';
  });

  /* ---------------- dashboard ---------------- */
  function renderDashboard(){
    const employees = Store.getEmployees();
    const slips = Store.getSlips();
    const now = new Date();
    const curMonth = MONTH_NAMES[now.getMonth()];
    const curYear = now.getFullYear();

    document.getElementById('statEmployees').textContent = employees.filter(e => e.active !== false).length;
    const slipsThisMonth = slips.filter(s => s.month === curMonth && s.year === curYear);
    document.getElementById('statSlipsMonth').textContent = slipsThisMonth.length;
    const payrollThisMonth = slipsThisMonth.reduce((sum, s) => sum + s.calc.netPay, 0);
    document.getElementById('statPayrollMonth').textContent = formatMoney(payrollThisMonth);
    document.getElementById('statSlipsTotal').textContent = slips.length;

    const body = document.getElementById('recentSlipsBody');
    body.innerHTML = '';
    const recent = slips.slice(0, 6);
    document.getElementById('recentEmpty').style.display = recent.length ? 'none' : 'block';
    recent.forEach(s => {
      const emp = Store.getEmployee(s.empId);
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${emp ? emp.name : s.empId}</td>
        <td>${s.month} ${s.year}</td>
        <td class="num">${formatMoney(s.calc.netPay)}</td>
        <td>${new Date(s.createdAt).toLocaleDateString('en-IN')}</td>
        <td class="row-actions"><button class="btn btn-ghost btn-sm" data-view="${s.slipId}">View</button></td>
      `;
      body.appendChild(tr);
    });
    body.querySelectorAll('[data-view]').forEach(b => {
      b.addEventListener('click', () => openSlipModal(b.dataset.view));
    });
  }

  /* ---------------- employees ---------------- */
  function renderEmployees(filter){
    const body = document.getElementById('employeesBody');
    const list = Store.getEmployees().filter(e => {
      if(!filter) return true;
      const f = filter.toLowerCase();
      return e.name.toLowerCase().includes(f) || e.id.toLowerCase().includes(f);
    });
    body.innerHTML = '';
    document.getElementById('employeesEmpty').style.display = list.length ? 'none' : 'block';
    list.forEach(emp => {
      const tr = document.createElement('tr');
      const status = emp.active === false
        ? '<span class="pill pill-rust">Inactive</span>'
        : '<span class="pill pill-teal">Active</span>';
      tr.innerHTML = `
        <td><span style="font-family:var(--font-mono); font-size:12.5px;">${emp.id}</span></td>
        <td>${emp.name}</td>
        <td>${emp.designation || '-'}</td>
        <td>${emp.department || '-'}</td>
        <td class="num">${formatMoney(emp.basic)}</td>
        <td>${status}</td>
        <td class="row-actions">
          <button class="btn btn-ghost btn-sm" data-edit="${emp.id}">Edit</button>
          <button class="btn btn-rust btn-sm" data-del="${emp.id}">Delete</button>
        </td>
      `;
      body.appendChild(tr);
    });
    body.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => openEmployeeModal(b.dataset.edit)));
    body.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => deleteEmployee(b.dataset.del)));
  }

  document.getElementById('empSearch').addEventListener('input', (e) => renderEmployees(e.target.value));
  document.getElementById('addEmployeeBtn').addEventListener('click', () => openEmployeeModal(null));

  const empOverlay = document.getElementById('empOverlay');
  function openEmployeeModal(empId){
    document.getElementById('empModalTitle').textContent = empId ? 'Edit Employee' : 'Add Employee';
    document.getElementById('empEditingId').value = empId || '';
    const fields = ['Name','Email','Designation','Department','JoinDate','Password','Basic','Hra','Da','OtherAllowance','Pf','Bank','AccountNo','Pan'];
    if(empId){
      const emp = Store.getEmployee(empId);
      document.getElementById('fName').value = emp.name || '';
      document.getElementById('fEmail').value = emp.email || '';
      document.getElementById('fDesignation').value = emp.designation || '';
      document.getElementById('fDepartment').value = emp.department || '';
      document.getElementById('fJoinDate').value = emp.joinDate || '';
      document.getElementById('fPassword').value = emp.password || '';
      document.getElementById('fBasic').value = emp.basic;
      document.getElementById('fHra').value = emp.hraPct;
      document.getElementById('fDa').value = emp.daPct;
      document.getElementById('fOtherAllowance').value = emp.otherAllowance;
      document.getElementById('fPf').value = emp.pfPct;
      document.getElementById('fBank').value = emp.bank || '';
      document.getElementById('fAccountNo').value = emp.accountNo || '';
      document.getElementById('fPan').value = emp.panNo || '';
      document.getElementById('fActive').value = String(emp.active !== false);
    }else{
      ['fName','fEmail','fDesignation','fDepartment','fJoinDate','fBank','fAccountNo','fPan'].forEach(id => document.getElementById(id).value = '');
      document.getElementById('fPassword').value = 'employee123';
      document.getElementById('fBasic').value = '';
      document.getElementById('fHra').value = 40;
      document.getElementById('fDa').value = 10;
      document.getElementById('fOtherAllowance').value = 0;
      document.getElementById('fPf').value = 12;
      document.getElementById('fActive').value = 'true';
    }
    empOverlay.classList.add('show');
  }
  document.querySelectorAll('[data-close-emp]').forEach(b => b.addEventListener('click', () => empOverlay.classList.remove('show')));

  document.getElementById('saveEmployeeBtn').addEventListener('click', () => {
    const editingId = document.getElementById('empEditingId').value;
    const name = document.getElementById('fName').value.trim();
    const basic = document.getElementById('fBasic').value;
    if(!name || !basic){
      toast('Name and Basic Salary are required.', true);
      return;
    }
    const emp = {
      id: editingId || Store.nextEmployeeId(),
      name,
      email: document.getElementById('fEmail').value.trim(),
      designation: document.getElementById('fDesignation').value.trim(),
      department: document.getElementById('fDepartment').value.trim(),
      joinDate: document.getElementById('fJoinDate').value,
      password: document.getElementById('fPassword').value || 'employee123',
      basic: Number(basic),
      hraPct: Number(document.getElementById('fHra').value) || 0,
      daPct: Number(document.getElementById('fDa').value) || 0,
      otherAllowance: Number(document.getElementById('fOtherAllowance').value) || 0,
      pfPct: Number(document.getElementById('fPf').value) || 0,
      bank: document.getElementById('fBank').value.trim(),
      accountNo: document.getElementById('fAccountNo').value.trim(),
      panNo: document.getElementById('fPan').value.trim(),
      active: document.getElementById('fActive').value === 'true'
    };
    Store.upsertEmployee(emp);
    empOverlay.classList.remove('show');
    toast(editingId ? 'Employee updated.' : 'Employee added.');
    renderEmployees();
  });

  function deleteEmployee(empId){
    if(!confirm('Delete this employee? Their salary history will remain in records.')) return;
    Store.deleteEmployee(empId);
    toast('Employee deleted.');
    renderEmployees();
  }

  /* ---------------- generate salary ---------------- */
  let currentCalc = null;

  function renderGenerateForm(){
    const empSelect = document.getElementById('genEmployee');
    empSelect.innerHTML = Store.getEmployees()
      .filter(e => e.active !== false)
      .map(e => `<option value="${e.id}">${e.id} — ${e.name}</option>`).join('');

    const monthSelect = document.getElementById('genMonth');
    if(!monthSelect.dataset.filled){
      monthSelect.innerHTML = MONTH_NAMES.map(m => `<option value="${m}">${m}</option>`).join('');
      monthSelect.dataset.filled = '1';
    }
    const now = new Date();
    monthSelect.value = MONTH_NAMES[now.getMonth()];
    document.getElementById('genYear').value = now.getFullYear();
    document.getElementById('genPTax').value = Store.getSettings().professionalTax || 0;
    document.getElementById('genBonus').value = 0;
    document.getElementById('genOtherDeduction').value = 0;
    document.getElementById('genPreviewWrap').innerHTML = '<div class="empty-state"><div class="glyph">▤</div>Select an employee and calculate to preview the payslip.</div>';
    document.getElementById('genActions').style.display = 'none';
    currentCalc = null;
  }

  document.getElementById('calcBtn').addEventListener('click', () => {
    const empId = document.getElementById('genEmployee').value;
    const emp = Store.getEmployee(empId);
    if(!emp){ toast('Please add an employee first.', true); return; }
    const month = document.getElementById('genMonth').value;
    const year = Number(document.getElementById('genYear').value);

    if(Store.slipExists(empId, month, year)){
      toast(`A slip for ${month} ${year} already exists for ${emp.name}.`, true);
      return;
    }

    const opts = {
      bonus: document.getElementById('genBonus').value,
      otherDeduction: document.getElementById('genOtherDeduction').value,
      professionalTax: document.getElementById('genPTax').value
    };
    const calc = SalaryCalc.compute(emp, opts);
    currentCalc = { emp, month, year, calc };

    const settings = Store.getSettings();
    const fakeSlip = { slipId: '(preview)', month, year, calc };
    document.getElementById('genPreviewWrap').innerHTML = renderSlipHTML(fakeSlip, emp, settings);
    document.getElementById('genActions').style.display = 'flex';
  });

  document.getElementById('genDownloadBtn').addEventListener('click', () => {
    if(!currentCalc) return;
    const settings = Store.getSettings();
    const fakeSlip = { slipId: 'PREVIEW', month: currentCalc.month, year: currentCalc.year, calc: currentCalc.calc };
    downloadSlipPDF(fakeSlip, currentCalc.emp, settings);
  });

  document.getElementById('genSaveBtn').addEventListener('click', () => {
    if(!currentCalc) return;
    const { emp, month, year, calc } = currentCalc;
    if(Store.slipExists(emp.id, month, year)){
      toast(`A slip for ${month} ${year} already exists for ${emp.name}.`, true);
      return;
    }
    const slip = {
      slipId: uid('SLIP'),
      empId: emp.id,
      month, year, calc,
      createdAt: new Date().toISOString()
    };
    Store.addSlip(slip);
    toast(`Salary slip issued for ${emp.name}.`);
    renderGenerateForm();
    goto('history');
  });

  /* ---------------- history ---------------- */
  function renderHistory(){
    const empFilterSelect = document.getElementById('histEmployee');
    if(!empFilterSelect.dataset.filled){
      empFilterSelect.innerHTML = '<option value="">All employees</option>' +
        Store.getEmployees().map(e => `<option value="${e.id}">${e.name}</option>`).join('');
      empFilterSelect.dataset.filled = '1';
    }
    const monthFilterSelect = document.getElementById('histMonth');
    if(!monthFilterSelect.dataset.filled){
      monthFilterSelect.innerHTML = '<option value="">All months</option>' +
        MONTH_NAMES.map(m => `<option value="${m}">${m}</option>`).join('');
      monthFilterSelect.dataset.filled = '1';
    }
    applyHistoryFilter();
  }

  function applyHistoryFilter(){
    const empId = document.getElementById('histEmployee').value;
    const month = document.getElementById('histMonth').value;
    const slips = Store.getSlips().filter(s => (!empId || s.empId === empId) && (!month || s.month === month));
    const body = document.getElementById('historyBody');
    body.innerHTML = '';
    document.getElementById('historyEmpty').style.display = slips.length ? 'none' : 'block';
    slips.forEach(s => {
      const emp = Store.getEmployee(s.empId);
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><span style="font-family:var(--font-mono); font-size:12px;">${s.slipId.slice(0,14)}</span></td>
        <td>${emp ? emp.name : s.empId}</td>
        <td>${s.month} ${s.year}</td>
        <td class="num">${formatMoney(s.calc.netPay)}</td>
        <td>${new Date(s.createdAt).toLocaleDateString('en-IN')}</td>
        <td class="row-actions">
          <button class="btn btn-ghost btn-sm" data-view="${s.slipId}">View</button>
          <button class="btn btn-rust btn-sm" data-delslip="${s.slipId}">Delete</button>
        </td>
      `;
      body.appendChild(tr);
    });
    body.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => openSlipModal(b.dataset.view)));
    body.querySelectorAll('[data-delslip]').forEach(b => b.addEventListener('click', () => {
      if(!confirm('Delete this salary slip permanently?')) return;
      Store.deleteSlip(b.dataset.delslip);
      toast('Slip deleted.');
      applyHistoryFilter();
      renderDashboard();
    }));
  }
  document.getElementById('histEmployee').addEventListener('change', applyHistoryFilter);
  document.getElementById('histMonth').addEventListener('change', applyHistoryFilter);

  /* ---------------- slip view modal ---------------- */
  const slipOverlay = document.getElementById('slipOverlay');
  let slipModalCurrent = null;

  function openSlipModal(slipId){
    const slip = Store.getSlips().find(s => s.slipId === slipId);
    if(!slip) return;
    const emp = Store.getEmployee(slip.empId);
    const settings = Store.getSettings();
    document.getElementById('slipModalBody').innerHTML = renderSlipHTML(slip, emp || { name: slip.empId, id: slip.empId }, settings);
    slipModalCurrent = { slip, emp };
    slipOverlay.classList.add('show');
  }
  document.querySelectorAll('[data-close-slip]').forEach(b => b.addEventListener('click', () => slipOverlay.classList.remove('show')));
  document.getElementById('slipModalDownload').addEventListener('click', () => {
    if(!slipModalCurrent) return;
    downloadSlipPDF(slipModalCurrent.slip, slipModalCurrent.emp, Store.getSettings());
  });

  /* ---------------- settings ---------------- */
  function renderSettings(){
    const s = Store.getSettings();
    document.getElementById('setCompanyName').value = s.companyName || '';
    document.getElementById('setCompanyTagline').value = s.companyTagline || '';
    document.getElementById('setPTax').value = s.professionalTax || 0;
    document.getElementById('setOldPass').value = '';
    document.getElementById('setNewPass').value = '';
  }
  document.getElementById('saveSettingsBtn').addEventListener('click', () => {
    const s = Store.getSettings();
    s.companyName = document.getElementById('setCompanyName').value.trim() || 'Your Company';
    s.companyTagline = document.getElementById('setCompanyTagline').value.trim();
    s.professionalTax = Number(document.getElementById('setPTax').value) || 0;
    Store.saveSettings(s);
    toast('Settings saved.');
  });
  document.getElementById('changePassBtn').addEventListener('click', () => {
    const admin = Store.getAdmin();
    const oldPass = document.getElementById('setOldPass').value;
    const newPass = document.getElementById('setNewPass').value;
    if(oldPass !== admin.password){ toast('Current password is incorrect.', true); return; }
    if(!newPass || newPass.length < 4){ toast('New password must be at least 4 characters.', true); return; }
    admin.password = newPass;
    Store.saveAdmin(admin);
    toast('Password updated.');
    document.getElementById('setOldPass').value = '';
    document.getElementById('setNewPass').value = '';
  });

  /* ---------------- boot ---------------- */
  goto('dashboard');
})();
