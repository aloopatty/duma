const assert = require('assert'), M = require('./www/money.js');
assert.deepStrictEqual(M.split(10000, [1, 1, 1]), [3334, 3333, 3333]);
assert.deepStrictEqual(M.split(100, [3333, 3333, 3334]), [33, 33, 34]);
assert.strictEqual(M.parse('0.29'), 29);
assert.strictEqual(M.parse('1.005'), null);
assert.strictEqual(M.fmt(-5), '-0.05');
let r = 1; const rnd = n => (r = (r * 48271) % 2147483647) % n;
for (let k = 0; k < 20000; k++) {
  const n = 2 + rnd(8), items = [];
  for (let j = 0; j <= rnd(10); j++) {
    const a = 1 + rnd(1e9), w = Array.from({ length: n }, () => rnd(5)); w[rnd(n)]++;
    const s = M.split(a, w);
    assert.strictEqual(s.reduce((x, y) => x + y), a);
    items.push({ a, p: rnd(n), s });
  }
  const b = M.balances(n, items), t = M.settle(b);
  assert.strictEqual(b.reduce((x, y) => x + y), 0);
  assert(t.length < n);
  t.forEach(x => { b[x.from] += x.a; b[x.to] -= x.a; });
  assert(b.every(v => v === 0));
}
console.log('All money tests passed (20,000 random groups)');
assert.deepStrictEqual(M.adjust(1000, [100, 0, 0]), [400, 300, 300]);
assert.strictEqual(M.adjust(100, [101, 0]), null);
assert.deepStrictEqual(M.balances(3, [{ pd: [600, 400, 0], s: [334, 333, 333] }]), [266, 67, -333]);
console.log('Multiple payer and adjustment tests passed');
assert.deepStrictEqual(M.due({ last: '2026-12', day: 31 }, '2027-03-15'), ['2027-01-31', '2027-02-28']);
console.log('Monthly repeat tests passed');
