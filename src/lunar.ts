// Âm lịch Việt Nam (thuật toán Hồ Ngọc Đức), múi giờ UTC+7
import { DOW } from './util';
const TZ = 7, PI = Math.PI, F = Math.floor;
export interface Lunar { day: number; month: number; year: number; leap: boolean }
function jdFrom(d: number, m: number, y: number): number {
  const a = F((14 - m) / 12), Y = y + 4800 - a, M = m + 12 * a - 3;
  let j = d + F((153 * M + 2) / 5) + 365 * Y + F(Y / 4) - F(Y / 100) + F(Y / 400) - 32045;
  if (j < 2299161) j = d + F((153 * M + 2) / 5) + 365 * Y + F(Y / 4) - 32083;
  return j;
}
function jdTo(jd: number): [number, number, number] {
  let a: number, b: number, c: number;
  if (jd > 2299160) { a = jd + 32044; b = F((4 * a + 3) / 146097); c = a - F(b * 146097 / 4); } else { b = 0; c = jd + 32082; }
  const d = F((4 * c + 3) / 1461), e = c - F(1461 * d / 4), m = F((5 * e + 2) / 153);
  return [e - F((153 * m + 2) / 5) + 1, m + 3 - 12 * F(m / 10), b * 100 + d - 4800 + F(m / 10)];
}
function newMoon(k: number): number {
  const T = k / 1236.85, T2 = T * T, T3 = T2 * T, r = PI / 180, s = Math.sin;
  const J = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3 + 0.00033 * s((166.56 + 132.87 * T - 0.009173 * T2) * r);
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
  const P = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
  const Fq = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  const C = (0.1734 - 0.000393 * T) * s(M * r) + 0.0021 * s(2 * r * M) - 0.4068 * s(P * r) + 0.0161 * s(r * 2 * P) - 0.0004 * s(r * 3 * P) + 0.0104 * s(r * 2 * Fq) - 0.0051 * s(r * (M + P)) - 0.0074 * s(r * (M - P)) + 0.0004 * s(r * (2 * Fq + M)) - 0.0004 * s(r * (2 * Fq - M)) - 0.0006 * s(r * (2 * Fq + P)) + 0.001 * s(r * (2 * Fq - P)) + 0.0005 * s(r * (2 * P + M));
  const dt = T < -11 ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3 : -0.000278 + 0.000265 * T + 0.000262 * T2;
  return J + C - dt;
}
const nmDay = (k: number) => F(newMoon(k) + 0.5 + TZ / 24);
function sunLong(jd: number): number {
  const T = (jd - 0.5 - TZ / 24 - 2451545) / 36525, T2 = T * T, r = PI / 180;
  const M = 357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2, L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  let L = (L0 + (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(r * M) + (0.019993 - 0.000101 * T) * Math.sin(r * 2 * M) + 0.00029 * Math.sin(r * 3 * M)) * r;
  L -= PI * 2 * F(L / (PI * 2)); return F(L / PI * 6);
}
function month11(y: number): number {
  const k = F((jdFrom(31, 12, y) - 2415021) / 29.530588853); let nm = nmDay(k);
  if (sunLong(nm) >= 9) nm = nmDay(k - 1); return nm;
}
function leapOff(a11: number): number {
  const k = F((a11 - 2415021.076998695) / 29.530588853 + 0.5); let last = 0, i = 1, arc = sunLong(nmDay(k + i));
  do { last = arc; i++; arc = sunLong(nmDay(k + i)); } while (arc !== last && i < 14); return i - 1;
}
export function solar2lunar(dd: number, mm: number, yy: number): Lunar {
  const dn = jdFrom(dd, mm, yy), k = F((dn - 2415021.076998695) / 29.530588853); let ms = nmDay(k + 1); if (ms > dn) ms = nmDay(k);
  let a11 = month11(yy), b11 = a11, ly: number;
  if (a11 >= ms) { ly = yy; a11 = month11(yy - 1); } else { ly = yy + 1; b11 = month11(yy + 1); }
  const diff = F((ms - a11) / 29); let leap = false, lm = diff + 11;
  if (b11 - a11 > 365) { const lo = leapOff(a11); if (diff >= lo) { lm = diff + 10; if (diff === lo) leap = true; } }
  if (lm > 12) lm -= 12; if (lm >= 11 && diff < 4) ly -= 1;
  return { day: dn - ms + 1, month: lm, year: ly, leap };
}
export function lunar2solar(ld: number, lm: number, ly: number, leap: boolean): [number, number, number] | null {
  let a11: number, b11: number;
  if (lm < 11) { a11 = month11(ly - 1); b11 = month11(ly); } else { a11 = month11(ly); b11 = month11(ly + 1); }
  const k = F(0.5 + (a11 - 2415021.076998695) / 29.530588853); let off = lm - 11; if (off < 0) off += 12;
  if (b11 - a11 > 365) { const lo = leapOff(a11); let lmn = lo - 2; if (lmn < 0) lmn += 12; if (leap && lm !== lmn) return null; if (leap || off >= lo) off += 1; }
  else if (leap) return null;
  return jdTo(nmDay(k + off) + ld - 1);
}
const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'], CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
export const yearCC = (y: number) => CAN[(y + 6) % 10] + ' ' + CHI[(y + 8) % 12];
export const dayCC = (d: Date) => { const j = jdFrom(d.getDate(), d.getMonth() + 1, d.getFullYear()); return CAN[(j + 9) % 10] + ' ' + CHI[(j + 1) % 12]; };
export const lunarOf = (d: Date) => solar2lunar(d.getDate(), d.getMonth() + 1, d.getFullYear());
export const lunFull = (d: Date) => { const l = lunarOf(d); return `Ngày ${l.day} tháng ${l.month}${l.leap ? ' nhuận' : ''} năm ${yearCC(l.year)} (${l.year}) · ngày ${dayCC(d)}`; };
const SH: Record<string, string> = { '1-1': 'Tết Dương lịch', '30-4': 'Giải phóng miền Nam', '1-5': 'Quốc tế Lao động', '2-9': 'Quốc khánh', '14-2': 'Valentine', '8-3': 'Quốc tế Phụ nữ', '1-6': 'Quốc tế Thiếu nhi', '20-10': 'Phụ nữ Việt Nam', '20-11': 'Nhà giáo Việt Nam', '24-12': 'Giáng sinh' };
const LH: Record<string, string> = { '1-1': 'Mùng 1 Tết Nguyên Đán', '2-1': 'Mùng 2 Tết', '3-1': 'Mùng 3 Tết', '15-1': 'Rằm tháng Giêng', '3-3': 'Tết Hàn Thực', '10-3': 'Giỗ Tổ Hùng Vương', '15-4': 'Phật Đản', '5-5': 'Tết Đoan Ngọ', '15-7': 'Vu Lan', '15-8': 'Tết Trung Thu', '9-9': 'Tết Trùng Cửu', '23-12': 'Ông Táo chầu trời' };
export function holidays(d: Date): string[] {
  const l = lunarOf(d), r: string[] = [], s = SH[`${d.getDate()}-${d.getMonth() + 1}`]; if (s) r.push(s);
  if (!l.leap) { const h = LH[`${l.day}-${l.month}`]; if (h) r.push(h); }
  const n = lunarOf(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)); if (n.day === 1 && n.month === 1 && !n.leap) r.push('Giao thừa');
  return r;
}
export const dowName = (d: Date) => DOW[d.getDay()];
