/* ============================================================
   Payslip rendering (on-screen) + PDF export via jsPDF
   ============================================================ */

function renderSlipHTML(slip, emp, settings){
  const c = slip.calc;
  return `
    <div class="slip" id="slipPrintArea">
      <div class="slip-head">
        <div>
          <h2>${settings.companyName}</h2>
          <div class="co-sub">${settings.companyTagline || ''}</div>
        </div>
        <div class="period">
          <div><strong>Salary Slip</strong></div>
          <div>${slip.month} ${slip.year}</div>
          <div class="muted">Slip ID: ${slip.slipId}</div>
        </div>
      </div>
      <div class="slip-grid">
        <div><span>Employee Name: </span>${emp.name}</div>
        <div><span>Employee ID: </span>${emp.id}</div>
        <div><span>Designation: </span>${emp.designation || '-'}</div>
        <div><span>Department: </span>${emp.department || '-'}</div>
        <div><span>Bank: </span>${emp.bank || '-'}</div>
        <div><span>Account No: </span>${emp.accountNo || '-'}</div>
        <div><span>PAN: </span>${emp.panNo || '-'}</div>
        <div><span>Date of Joining: </span>${emp.joinDate || '-'}</div>
      </div>
      <table>
        <thead><tr><th>Earnings</th><th class="num">Amount</th><th>Deductions</th><th class="num">Amount</th></tr></thead>
        <tbody>
          <tr><td>Basic Salary</td><td class="num">${formatMoney(c.basic)}</td><td>Provident Fund (PF)</td><td class="num">${formatMoney(c.pf)}</td></tr>
          <tr><td>House Rent Allowance</td><td class="num">${formatMoney(c.hra)}</td><td>Professional Tax</td><td class="num">${formatMoney(c.professionalTax)}</td></tr>
          <tr><td>Dearness Allowance</td><td class="num">${formatMoney(c.da)}</td><td>Other Deductions</td><td class="num">${formatMoney(c.otherDeduction)}</td></tr>
          <tr><td>Other Allowance</td><td class="num">${formatMoney(c.otherAllowance)}</td><td></td><td class="num"></td></tr>
          <tr><td>Bonus</td><td class="num">${formatMoney(c.bonus)}</td><td></td><td class="num"></td></tr>
          <tr><td><strong>Gross Earnings</strong></td><td class="num"><strong>${formatMoney(c.grossEarnings)}</strong></td>
              <td><strong>Total Deductions</strong></td><td class="num"><strong>${formatMoney(c.totalDeductions)}</strong></td></tr>
          <tr class="net-row"><td colspan="3">Net Pay</td><td class="num">${formatMoney(c.netPay)}</td></tr>
        </tbody>
      </table>
      <p class="muted" style="font-size:11.5px;">This is a system-generated salary slip and does not require a signature.</p>
    </div>
  `;
}

function downloadSlipPDF(slip, emp, settings){
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const marginX = 48;
  let y = 56;

  doc.setFont('helvetica', 'bold'); doc.setFontSize(16);
  doc.text(settings.companyName, marginX, y);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(90);
  y += 16;
  doc.text(settings.companyTagline || '', marginX, y);
  doc.setTextColor(20);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(12);
  doc.text('Salary Slip - ' + slip.month + ' ' + slip.year, 400, 56, { align: 'left' });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5);
  doc.text('Slip ID: ' + slip.slipId, 400, 70);

  y += 22;
  doc.setDrawColor(28,35,33);
  doc.setLineWidth(1.1);
  doc.line(marginX, y, 547, y);
  y += 22;

  const rows = [
    ['Employee Name', emp.name, 'Employee ID', emp.id],
    ['Designation', emp.designation || '-', 'Department', emp.department || '-'],
    ['Bank', emp.bank || '-', 'Account No', emp.accountNo || '-'],
    ['PAN', emp.panNo || '-', 'Date of Joining', emp.joinDate || '-']
  ];
  doc.setFontSize(10);
  rows.forEach(r => {
    doc.setFont('helvetica','normal'); doc.setTextColor(90);
    doc.text(r[0] + ':', marginX, y);
    doc.text(r[2] + ':', 320, y);
    doc.setTextColor(20); doc.setFont('helvetica','bold');
    doc.text(String(r[1]), marginX + 95, y);
    doc.text(String(r[3]), 320 + 95, y);
    y += 17;
  });

  y += 12;
  const c = slip.calc;
  const tableRows = [
    ['Basic Salary', formatMoney(c.basic), 'Provident Fund (PF)', formatMoney(c.pf)],
    ['House Rent Allowance', formatMoney(c.hra), 'Professional Tax', formatMoney(c.professionalTax)],
    ['Dearness Allowance', formatMoney(c.da), 'Other Deductions', formatMoney(c.otherDeduction)],
    ['Other Allowance', formatMoney(c.otherAllowance), '', ''],
    ['Bonus', formatMoney(c.bonus), '', '']
  ];

  doc.setFillColor(242,242,237);
  doc.rect(marginX, y, 547 - marginX, 20, 'F');
  doc.setFont('helvetica','bold'); doc.setFontSize(9.5); doc.setTextColor(60);
  doc.text('EARNINGS', marginX + 6, y + 14);
  doc.text('AMOUNT', 240, y + 14, { align: 'right' });
  doc.text('DEDUCTIONS', 300, y + 14);
  doc.text('AMOUNT', 547 - 6, y + 14, { align: 'right' });
  y += 20;

  doc.setFont('helvetica','normal'); doc.setFontSize(10); doc.setTextColor(20);
  tableRows.forEach(r => {
    y += 20;
    doc.text(r[0], marginX + 6, y);
    doc.text(r[1], 240, y, { align: 'right' });
    doc.text(r[2], 300, y);
    if(r[3]) doc.text(r[3], 547 - 6, y, { align: 'right' });
  });

  y += 14;
  doc.setDrawColor(216,217,206);
  doc.line(marginX, y, 547, y);
  y += 18;
  doc.setFont('helvetica','bold');
  doc.text('Gross Earnings', marginX + 6, y);
  doc.text(formatMoney(c.grossEarnings), 240, y, { align: 'right' });
  doc.text('Total Deductions', 300, y);
  doc.text(formatMoney(c.totalDeductions), 547 - 6, y, { align: 'right' });

  y += 26;
  doc.setFillColor(241,228,203);
  doc.rect(marginX, y - 15, 547 - marginX, 26, 'F');
  doc.setFontSize(12.5);
  doc.text('NET PAY', marginX + 6, y + 3);
  doc.text(formatMoney(c.netPay), 547 - 6, y + 3, { align: 'right' });

  y += 40;
  doc.setFont('helvetica','normal'); doc.setFontSize(8.5); doc.setTextColor(120);
  doc.text('This is a system-generated salary slip and does not require a signature.', marginX, y);

  doc.save(`Payslip_${emp.id}_${slip.month}_${slip.year}.pdf`);
}
