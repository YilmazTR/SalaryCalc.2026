const test = require('node:test');
const assert = require('node:assert');
const { YEARS, annual, keptFromNext, hourlyGross } = require('./taxengine.js');
const near = (a, b, tol = 0.5) => assert.ok(Math.abs(a - b) <= tol, `${a} is not near ${b}`);

test('bracket sums match the CRA rate-minus-constant tables', () => {
  const published = {
    2026: { fed: [0, 3804, 10241, 15685, 26024], ns: [0, 1909, 2976, 3784, 9283] },
    2027: { fed: [0, 3903, 10508, 16092, 26701], ns: [0, 1976, 3080, 3917, 9608] }
  };
  for (const [year, p] of Object.entries(published)) {
    for (const key of ['fed', 'ns']) {
      const t = YEARS[year][key];
      let k = 0;
      t.from.forEach((from, i) => { if (i) k += from * (t.rate[i] - t.rate[i - 1]); near(k, p[key][i], 1); });
    }
  }
});
test('yearly maximums match published figures', () => {
  const a = annual({ year: 2027, employment: 200000 });
  near(a.cpp, 4209); near(a.cpp2, 428); near(a.ei, 1161.12);
  const b = annual({ year: 2026, employment: 200000 });
  near(b.cpp, 4230.45); near(b.cpp2, 416); near(b.ei, 1123.07);
});
test('2027 salary of 60,000 matches a hand calculation', () => {
  const r = annual({ year: 2027, employment: 60000 });
  const base = 56500 * 0.0475, ei = 60000 * 0.0164, net = 60000 - 56500 * 0.01;
  near(r.federal, net * 0.14 - 0.14 * (16879 + base + ei + 1540), 0.01);
  near(r.provincial, 32080 * 0.0879 + (net - 32080) * 0.1495 - 0.0879 * (12350 + base + ei), 0.01);
});
test('low income pays no tax and take-home never exceeds gross', () => {
  assert.strictEqual(annual({ year: 2026, employment: 10000 }).tax, 0);
  for (let s = 0; s <= 300000; s += 5000) assert.ok(annual({ year: 2027, employment: s }).takeHome <= s + 1e-9);
});
test('RRSP lowers tax and bad input is rejected', () => {
  assert.ok(annual({ year: 2026, employment: 80000, rrsp: 5000 }).tax < annual({ year: 2026, employment: 80000 }).tax);
  assert.throws(() => annual({ year: 2025, employment: 1 }));
  assert.throws(() => annual({ year: 2027, employment: -1 }));
  const k = keptFromNext({ year: 2027, employment: 60000 });
  assert.ok(k > 50 && k < 80);
});
test('overtime starts after 48 hours, and after 44 from April 2027', () => {
  const at = (year, hours, overtime) => hourlyGross({ year, wage: 20, hours, overtime }).gross;
  near(at(2026, 48), 20 * 48 * 52, 0.01);
  near(at(2026, 50), 20 * 50 * 52 + 2 * 52 * 10, 0.01);
  near(at(2027, 44), 20 * 44 * 52, 0.01);
  near(at(2027, 46), 20 * 46 * 52 + 2 * 39 * 10, 0.01);
  near(at(2027, 50), 20 * 50 * 52 + (2 * 13 + 6 * 39) * 10, 0.01);
  near(at(2027, 50, false), 20 * 50 * 52, 0.01);
  assert.throws(() => at(2027, 169));
  assert.throws(() => hourlyGross({ year: 2027, wage: -1, hours: 40 }));
});
