'use strict';
const form = document.getElementById('form');
const out = document.getElementById('out');
const money = n => n.toLocaleString('en-CA', { style: 'currency', currency: 'CAD' });

function render() {
  const f = form.elements;
  const hourly = f.type.value === 'hourly';
  document.getElementById('hoursWrap').hidden = !hourly;
  document.getElementById('amountLabel').textContent = hourly ? 'Hourly wage ($)' : 'Yearly salary ($)';
  const year = Number(f.year.value), periods = Number(f.periods.value);
  const amount = Number(f.amount.value || 0), hours = Number(f.hours.value || 0);
  const gross = hourly ? amount * hours * 52 : amount;
  let r, kept;
  try {
    r = TaxEngine.annual({ year, employment: gross });
    kept = TaxEngine.keptFromNext({ year, employment: gross });
  } catch (err) {
    out.innerHTML = `<p class="error">${err.message}</p>`;
    return;
  }
  const rows = [
    ['Gross pay', r.employment, 'What your employer agrees to pay.'],
    ['Federal income tax', -r.federal, 'Tax for the Government of Canada, after your basic credits.'],
    ['Nova Scotia income tax', -r.provincial, 'Tax for the province, after your basic credits.'],
    ['Canada Pension Plan', -r.cpp, 'Builds your retirement pension.'],
    ['CPP second contribution', -r.cpp2, 'Only on earnings between the two yearly pension limits.'],
    ['Employment Insurance', -r.ei, 'Insurance for job loss and special leave.'],
    ['Take-home pay', r.takeHome, 'What reaches your bank account.']
  ];
  let html = `<div class="card"><h2>You take home</h2><p class="big">${money(r.takeHome / periods)}</p>
    <p class="sub">each pay, or ${money(r.takeHome)} a year. Of your next $100 of salary, you would keep about ${money(kept)}.</p></div>
    <div class="card scroll"><table><tr><th>Where it goes</th><th>Per pay</th><th>Per year</th></tr>` +
    rows.map(([name, v, why]) => `<tr><td>${name}<small>${why}</small></td><td>${money(v / periods || 0)}</td><td>${money(v || 0)}</td></tr>`).join('') +
    '</table></div>';
  if (f.compare.value !== '') {
    const o = TaxEngine.annual({ year, employment: Math.max(0, Number(f.compare.value)) });
    const diff = o.takeHome - r.takeHome;
    html += `<div class="card"><h2>Comparison</h2><p>A salary of ${money(o.employment)} gives ${money(o.takeHome / periods)} per pay:
      <strong>${money(Math.abs(diff))} ${diff >= 0 ? 'more' : 'less'}</strong> a year after deductions.</p></div>`;
  }
  out.innerHTML = html;
}
form.addEventListener('input', render);
form.addEventListener('submit', e => e.preventDefault());
render();
