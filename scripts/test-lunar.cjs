// Kiểm thử thuật toán âm lịch với các mốc đã biết (UTC+7)
const assert = require('assert');
const L = require('../.test-build/lunar.js');
const eq = (d, m, y, exp) => { const r = L.solar2lunar(d, m, y); assert.deepStrictEqual(r, exp, `${d}/${m}/${y} -> ${JSON.stringify(r)}`); };
// Mùng 1 Tết
eq(22, 1, 2023, { day: 1, month: 1, year: 2023, leap: false });
eq(10, 2, 2024, { day: 1, month: 1, year: 2024, leap: false });
eq(29, 1, 2025, { day: 1, month: 1, year: 2025, leap: false });
eq(17, 2, 2026, { day: 1, month: 1, year: 2026, leap: false });
eq(6, 2, 2027, { day: 1, month: 1, year: 2027, leap: false });
// Tháng nhuận
eq(22, 3, 2023, { day: 1, month: 2, year: 2023, leap: true });
eq(23, 5, 2020, { day: 1, month: 4, year: 2020, leap: true });
eq(25, 7, 2025, { day: 1, month: 6, year: 2025, leap: true });
eq(23, 8, 2025, { day: 1, month: 7, year: 2025, leap: false });
// Cuối năm âm / đầu năm dương
eq(31, 12, 2023, { day: 19, month: 11, year: 2023, leap: false });
eq(9, 2, 2024, { day: 30, month: 12, year: 2023, leap: false });
// Đổi ngược âm -> dương
assert.deepStrictEqual(L.lunar2solar(1, 1, 2027, false), [6, 2, 2027]);
assert.deepStrictEqual(L.lunar2solar(1, 2, 2023, true), [22, 3, 2023]);
assert.strictEqual(L.lunar2solar(1, 3, 2023, true), null);
// Vòng lặp: mọi ngày 2000-2040 đổi qua lại phải khớp
let n = 0;
for (let t = new Date(2000, 0, 1); t < new Date(2040, 0, 1); t = new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1)) {
  const l = L.solar2lunar(t.getDate(), t.getMonth() + 1, t.getFullYear());
  const s = L.lunar2solar(l.day, l.month, l.year, l.leap);
  assert.deepStrictEqual(s, [t.getDate(), t.getMonth() + 1, t.getFullYear()], `vòng lặp lỗi ${t.toDateString()}`); n++;
}
// Can Chi
assert.strictEqual(L.yearCC(2024), 'Giáp Thìn'); assert.strictEqual(L.yearCC(2026), 'Bính Ngọ');
assert.strictEqual(L.dayCC(new Date(2000, 0, 1)), 'Mậu Ngọ');
console.log('Lịch âm: tất cả kiểm thử đạt (' + n + ' ngày đổi qua lại khớp).');
