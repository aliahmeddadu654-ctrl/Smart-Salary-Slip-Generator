/* ============================================================
   Smart Salary — data layer (localStorage)
   All app data lives under these keys. No backend required —
   everything works fully offline once the page is opened.
   ============================================================ */
const DB_KEYS = {
  admin: 'ss_admin',
  employees: 'ss_employees',
  slips: 'ss_slips',
  settings: 'ss_settings',
  session: 'ss_session'
};

const Store = {
  _read(key, fallback){
    try{
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    }catch(e){ return fallback; }
  },
  _write(key, value){
    localStorage.setItem(key, JSON.stringify(value));
  },

  init(){
    if(!localStorage.getItem(DB_KEYS.admin)){
      this._write(DB_KEYS.admin, { username: 'admin', password: 'admin123', name: 'Admin' });
    }
    if(!localStorage.getItem(DB_KEYS.settings)){
      this._write(DB_KEYS.settings, {
        companyName: 'Nimbus Retail Pvt. Ltd.',
        companyTagline: 'Payroll & Salary Office',
        currency: 'INR',
        professionalTax: 200
      });
    }
    if(!localStorage.getItem(DB_KEYS.employees)){
      const seed = [
        {
          id: 'EMP001', name: 'Rohan Mehta', email: 'rohan.mehta@example.com',
          designation: 'Senior Developer', department: 'Engineering',
          joinDate: '2022-03-14', password: 'employee123',
          bank: 'HDFC Bank', accountNo: 'XXXX4821', panNo: 'ABCDE1234F',
          basic: 42000, hraPct: 40, daPct: 10, otherAllowance: 3000,
          pfPct: 12, active: true
        },
        {
          id: 'EMP002', name: 'Priya Shah', email: 'priya.shah@example.com',
          designation: 'UI/UX Designer', department: 'Design',
          joinDate: '2023-01-09', password: 'employee123',
          bank: 'ICICI Bank', accountNo: 'XXXX7710', panNo: 'PQXRS5678K',
          basic: 35000, hraPct: 40, daPct: 10, otherAllowance: 2500,
          pfPct: 12, active: true
        }
      ];
      this._write(DB_KEYS.employees, seed);
    }
    if(!localStorage.getItem(DB_KEYS.slips)) this._write(DB_KEYS.slips, []);
  },

  getSettings(){ return this._read(DB_KEYS.settings, {}); },
  saveSettings(s){ this._write(DB_KEYS.settings, s); },

  getAdmin(){ return this._read(DB_KEYS.admin, {}); },
  saveAdmin(a){ this._write(DB_KEYS.admin, a); },

  getEmployees(){ return this._read(DB_KEYS.employees, []); },
  saveEmployees(list){ this._write(DB_KEYS.employees, list); },
  getEmployee(id){ return this.getEmployees().find(e => e.id === id); },
  upsertEmployee(emp){
    const list = this.getEmployees();
    const idx = list.findIndex(e => e.id === emp.id);
    if(idx >= 0) list[idx] = emp; else list.push(emp);
    this.saveEmployees(list);
  },
  deleteEmployee(id){
    this.saveEmployees(this.getEmployees().filter(e => e.id !== id));
  },
  nextEmployeeId(){
    const list = this.getEmployees();
    let max = 0;
    list.forEach(e => {
      const n = parseInt(String(e.id).replace(/\D/g,''), 10);
      if(!isNaN(n)) max = Math.max(max, n);
    });
    return 'EMP' + String(max + 1).padStart(3, '0');
  },

  getSlips(){ return this._read(DB_KEYS.slips, []); },
  saveSlips(list){ this._write(DB_KEYS.slips, list); },
  addSlip(slip){
    const list = this.getSlips();
    list.unshift(slip);
    this.saveSlips(list);
  },
  deleteSlip(slipId){
    this.saveSlips(this.getSlips().filter(s => s.slipId !== slipId));
  },
  slipsForEmployee(empId){
    return this.getSlips().filter(s => s.empId === empId);
  },
  slipExists(empId, month, year){
    return this.getSlips().some(s => s.empId === empId && s.month === month && s.year === year);
  },

  getSession(){ return this._read(DB_KEYS.session, null); },
  setSession(sess){ this._write(DB_KEYS.session, sess); },
  clearSession(){ localStorage.removeItem(DB_KEYS.session); }
};

Store.init();

/* ---------- salary calculation ---------- */
const SalaryCalc = {
  compute(emp, opts){
    opts = opts || {};
    const basic = Number(emp.basic) || 0;
    const hra = round2(basic * (Number(emp.hraPct) || 0) / 100);
    const da = round2(basic * (Number(emp.daPct) || 0) / 100);
    const otherAllowance = Number(emp.otherAllowance) || 0;
    const bonus = Number(opts.bonus) || 0;

    const grossEarnings = round2(basic + hra + da + otherAllowance + bonus);

    const pf = round2(basic * (Number(emp.pfPct) || 0) / 100);
    const professionalTax = Number(opts.professionalTax) || 0;
    const otherDeduction = Number(opts.otherDeduction) || 0;
    const totalDeductions = round2(pf + professionalTax + otherDeduction);

    const netPay = round2(grossEarnings - totalDeductions);

    return {
      basic, hra, da, otherAllowance, bonus, grossEarnings,
      pf, professionalTax, otherDeduction, totalDeductions,
      netPay
    };
  }
};

function round2(n){ return Math.round((n + Number.EPSILON) * 100) / 100; }

function formatMoney(n){
  const v = Number(n) || 0;
  return '₹' + v.toLocaleString('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: 2 });
}

const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];

function toast(msg, isErr){
  let el = document.getElementById('globalToast');
  if(!el){
    el = document.createElement('div');
    el.id = 'globalToast';
    el.className = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.toggle('err', !!isErr);
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), 2600);
}

function uid(prefix){
  return prefix + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2,7);
}

function requireRole(role){
  const sess = Store.getSession();
  if(!sess || sess.role !== role){
    window.location.href = 'index.html';
    return { role: role, name: '', empId: '' };
  }
  return sess;
}
