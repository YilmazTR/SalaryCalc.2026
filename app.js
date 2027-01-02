'use strict';
const form = document.getElementById('form');
const out = document.getElementById('out');
const money = n => n.toLocaleString('en-CA', { style: 'currency', currency: 'CAD' });


/* Everything the page shows for one wage or salary in one year. */
function calculate(amount, year, f) {
  const hourly = f.type.value === 'hourly';
  const rrsp = Number(f.rrsp.value || 0);
  const pay = hourly
    ? TaxEngine.hourlyGross({ year, wage: amount, hours: Number(f.hours.value || 0), overtime: f.overtime.value === 'yes' })
    : { gross: amount, extraHours: 0, overtimePay: 0 };
  if (rrsp > 0 && rrsp > pay.gross) throw new Error('RRSP or pension contributions cannot be more than gross pay.');
  const input = { year, employment: pay.gross, rrsp };
  const r = TaxEngine.annual(input);
  return { ...r, ...pay, cash: r.takeHome - rrsp, kept: TaxEngine.keptFromNext(input) };
}
const change = (diff, more, less) => Math.abs(diff) < 0.005 ? 'the same' : `${money(Math.abs(diff))} ${diff > 0 ? more : less}`;

function render() {
  const f = form.elements;
  const hourly = f.type.value === 'hourly';
  document.getElementById('hoursWrap').hidden = !hourly;
  document.getElementById('overtimeWrap').hidden = !hourly;
  document.getElementById('amountLabel').textContent = hourly ? 'Hourly wage ($)' : 'Yearly salary ($)';
  document.getElementById('compareLabel').textContent = hourly ? 'Compare with wage ($, optional)' : 'Compare with salary ($, optional)';
  const year = Number(f.year.value), periods = Number(f.periods.value);
  const amount = Number(f.amount.value || 0), otherYear = year === 2027 ? 2026 : 2027;
  let r, other, o;
  try {
    r = calculate(amount, year, f);
    other = calculate(amount, otherYear, f);
    if (f.compare.value !== '') o = calculate(Number(f.compare.value), year, f);
  } catch (err) {
    out.innerHTML = `<p class="error">${err.message}</p>`;
    return;
  }
  const rows = [
    ['Gross pay', r.employment, r.extraHours
      ? `Includes ${money(r.overtimePay)} a year for ${r.extraHours.toLocaleString('en-CA')} overtime hours.`
      : 'What your employer agrees to pay.'],
    ['Federal income tax', -r.federal, 'Tax for the Government of Canada, after your basic credits.'],
    ['Nova Scotia income tax', -r.provincial, 'Tax for the province, after your basic credits.'],
    ['Canada Pension Plan', -r.cpp, 'Builds your retirement pension.'],
    ['CPP second contribution', -r.cpp2, 'Only on earnings between the two yearly pension limits.'],
    ['Employment Insurance', -r.ei, 'Insurance for job loss and special leave.']
  ];
  if (r.rrsp) rows.push(['RRSP or pension', -r.rrsp, 'Your own savings. They lower your income tax now.']);
  rows.push(['Take-home pay', r.cash, 'What is left for you to spend.']);
  let html = `<div class="card"><h2>You take home</h2><p class="big">${money(r.cash / periods)}</p>
    <p class="sub">each pay, or ${money(r.cash)} a year. Of your next $100 of pay, you would keep about ${money(r.kept)}.</p></div>
    <div class="card scroll"><table><tr><th>Where it goes</th><th>Per pay</th><th>Per year</th></tr>` +
    rows.map(([name, v, why]) => `<tr><td>${name}<small>${why}</small></td><td>${money(v / periods || 0)}</td><td>${money(v || 0)}</td></tr>`).join('') +
    '</table></div>';
  if (o) {
    html += `<div class="card"><h2>Comparison</h2><p>${hourly ? 'A wage' : 'A salary'} of ${money(Number(f.compare.value))} gives ${money(o.cash / periods)} per pay.
      Over the year, your take-home pay would be <strong>${change(o.cash - r.cash, 'more', 'less')}</strong>.</p></div>`;
  }
  const [y26, y27] = year === 2026 ? [r, other] : [other, r];
  html += `<div class="card"><h2>2026 and 2027</h2><p>The same ${hourly ? "wage and hours give" : "salary gives"} ${money(y26.cash)} in 2026 and ${money(y27.cash)} in 2027.
    Your 2027 take-home pay is <strong>${change(y27.cash - y26.cash, 'higher', 'lower')}</strong>.</p></div>`;
  out.innerHTML = html;
}
form.addEventListener('input', render);
form.addEventListener('submit', e => e.preventDefault());
render();
