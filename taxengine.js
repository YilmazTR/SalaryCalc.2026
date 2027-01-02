/* Nova Scotia employee tax engine. Figures: CRA T4127 (122nd to 124th editions). */
(function (root) {
  'use strict';
  const YEARS = {
    2026: {
      fed: { from: [0, 58523, 117045, 181440, 258482], rate: [0.14, 0.205, 0.26, 0.29, 0.33] },
      bpa: { max: 16452, min: 14829, start: 181440, end: 258482 }, cea: 1501,
      ns: { from: [0, 30995, 61991, 97417, 157124], rate: [0.0879, 0.1495, 0.1667, 0.175, 0.21], bpa: 11932 },
      cpp: { exempt: 3500, ympe: 74600, yampe: 85000, base: 0.0495, extra: 0.01, second: 0.04 },
      ei: { rate: 0.0163, max: 68900 }
    },
    2027: {
      fed: { from: [0, 60044, 120088, 186157, 265203], rate: [0.14, 0.205, 0.26, 0.29, 0.33] },
      bpa: { max: 16879, min: 15214, start: 186157, end: 265203 }, cea: 1540,
      ns: { from: [0, 32080, 64160, 100827, 162624], rate: [0.0879, 0.1495, 0.1667, 0.175, 0.21], bpa: 12350 },
      cpp: { exempt: 3500, ympe: 76700, yampe: 87400, base: 0.0475, extra: 0.01, second: 0.04 },
      ei: { rate: 0.0164, max: 70800 }
    }
  };
  const clamp = (x, lo, hi) => Math.min(Math.max(x, lo), hi);

  function brackets(table, income) {
    const rows = [];
    for (let i = 0; i < table.from.length; i++) {
      const lo = table.from[i], hi = i + 1 < table.from.length ? table.from[i + 1] : Infinity;
      const inside = clamp(income - lo, 0, hi - lo);
      if (inside > 0) rows.push({ from: lo, to: hi, rate: table.rate[i], income: inside, tax: inside * table.rate[i] });
    }
    return rows;
  }
  const total = rows => rows.reduce((s, r) => s + r.tax, 0);

  /* employment: gross salary; other: other taxable income; rrsp: deductible contributions. */
  function annual({ year, employment = 0, other = 0, rrsp = 0 }) {
    const y = YEARS[year];
    if (!y) throw new Error('Unsupported tax year: ' + year);
    for (const v of [employment, other, rrsp]) {
      if (!Number.isFinite(v) || v < 0) throw new Error('Amounts must be zero or more.');
    }
    const c = y.cpp;
    const pensionable = clamp(employment - c.exempt, 0, c.ympe - c.exempt);
    const cppBase = pensionable * c.base, cppExtra = pensionable * c.extra;
    const cpp2 = clamp(employment - c.ympe, 0, c.yampe - c.ympe) * c.second;
    const ei = Math.min(employment, y.ei.max) * y.ei.rate;
    const netIncome = Math.max(0, employment + other - rrsp - cppExtra - cpp2);

    const b = y.bpa;
    const bpa = b.max - clamp((netIncome - b.start) / (b.end - b.start), 0, 1) * (b.max - b.min);
    const fedRows = brackets(y.fed, netIncome);
    const fedCredits = y.fed.rate[0] * (bpa + cppBase + ei + Math.min(employment, y.cea));
    const federal = Math.max(0, total(fedRows) - fedCredits);
    const nsRows = brackets(y.ns, netIncome);
    const nsCredits = y.ns.rate[0] * (y.ns.bpa + cppBase + ei);
    const provincial = Math.max(0, total(nsRows) - nsCredits);

    const cpp = cppBase + cppExtra, tax = federal + provincial;
    const deductions = tax + cpp + cpp2 + ei;
    return {
      year, employment, other, rrsp, netIncome, bpa, cpp, cpp2, ei, federal, provincial, tax, deductions,
      takeHome: employment + other - deductions,
      fedRows, nsRows, fedCredits, nsCredits
    };
  }

  /* What is kept from the next `step` dollars of salary. */
  function keptFromNext(input, step = 100) {
    const a = annual(input);
    const b = annual({ ...input, employment: (input.employment || 0) + step });
    return b.takeHome - a.takeHome;
  }

  /* Nova Scotia general overtime rule: 1.5 times the regular wage past a weekly threshold.
     The threshold drops from 48 to 44 hours on April 1, 2027 (S.N.S. 2026, c. 17). */
  const OVERTIME = {
    2026: [{ weeks: 52, after: 48 }],
    2027: [{ weeks: 13, after: 48 }, { weeks: 39, after: 44 }]
  };
  function hourlyGross({ year, wage, hours, overtime = true }) {
    const periods = OVERTIME[year];
    if (!periods) throw new Error('Unsupported tax year: ' + year);
    if (!Number.isFinite(wage) || wage < 0) throw new Error('Amounts must be zero or more.');
    if (!Number.isFinite(hours) || hours < 0 || hours > 168) throw new Error('Hours per week must be between 0 and 168.');
    const regular = wage * hours * 52;
    const extraHours = overtime ? periods.reduce((s, p) => s + p.weeks * Math.max(0, hours - p.after), 0) : 0;
    const premium = extraHours * wage * 0.5;
    return { gross: regular + premium, extraHours, overtimePay: extraHours * wage * 1.5 };
  }

  const api = { YEARS, OVERTIME, annual, keptFromNext, hourlyGross };
  if (typeof module !== 'undefined') module.exports = api; else root.TaxEngine = api;
})(this);
