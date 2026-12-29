// All money is integer paise/cents. No floating-point arithmetic on amounts.
const M = {
  parse(s) {
    const m = /^\s*(\d{1,9})(?:\.(\d{0,2}))?\s*$/.exec(s);
    return m ? Number(m[1]) * 100 + Number((m[2] || '').padEnd(2, '0')) : null;
  },
  fmt(n) {
    const a = Math.abs(n);
    return (n < 0 ? '-' : '') + Math.floor(a / 100) + '.' + String(a % 100).padStart(2, '0');
  },
  // Return scheduled monthly dates after the last processed month, through today.
  // Short months are clamped (for example, day 31 becomes February 28/29).
  due(repeat, today) {
    if (!repeat || !/^\d{4}-\d{2}$/.test(repeat.last || '') ||
        !/^\d{4}-\d{2}-\d{2}$/.test(today || '') ||
        !Number.isInteger(repeat.day) || repeat.day < 1 || repeat.day > 31) return [];
    const [lastYear, lastMonth] = repeat.last.split('-').map(Number);
    const [todayYear, todayMonth] = today.slice(0, 7).split('-').map(Number);
    let year = lastYear, month = lastMonth;
    const out = [];
    while (year < todayYear || (year === todayYear && month < todayMonth)) {
      month++;
      if (month === 13) { month = 1; year++; }
      const finalDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
      const day = Math.min(repeat.day, finalDay);
      const date = year + '-' + String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0');
      if (date <= today) out.push(date);
    }
    // Include this month only when its scheduled day has already arrived.
    if (year === todayYear && month === todayMonth) {
      const finalDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
      const day = Math.min(repeat.day, finalDay);
      const date = year + '-' + String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0');
      if (date <= today) out.push(date);
    }
    return out;
  },
  // Largest-remainder split: the shares always add up to the total.
  split(total, weights) {
    const W = BigInt(weights.reduce((a, b) => a + b, 0)), T = BigInt(total);
    if (!W) return null;
    const out = weights.map(w => Number(T * BigInt(w) / W));
    const rem = weights.map((w, i) => [Number(T * BigInt(w) % W), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
    let left = total - out.reduce((a, b) => a + b, 0);
    for (let k = 0; left > 0; k++, left--) out[rem[k][1]]++;
    return out;
  },
  // Extra amounts per person; the remainder is split equally.
  adjust(total, extra) {
    const rest = total - extra.reduce((a, b) => a + b, 0);
    return rest < 0 ? null : M.split(rest, extra.map(() => 1)).map((v, i) => v + extra[i]);
  },
  balances(n, items) {
    const b = Array(n).fill(0);
    for (const x of items) { if (x.pd) x.pd.forEach((v, i) => b[i] += v); else b[x.p] += x.a; x.s.forEach((v, i) => b[i] -= v); }
    return b;
  },
  // Match the biggest creditor with the biggest debtor: at most n-1 payments.
  settle(balances) {
    const b = balances.slice(), out = [];
    for (;;) {
      let hi = 0, lo = 0;
      b.forEach((v, i) => { if (v > b[hi]) hi = i; if (v < b[lo]) lo = i; });
      if (!b[hi]) return out;
      const a = Math.min(b[hi], -b[lo]);
      out.push({ from: lo, to: hi, a });
      b[hi] -= a; b[lo] += a;
    }
  }
};
if (typeof module !== 'undefined') module.exports = M;
