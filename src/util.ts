export const pad = (n: number) => String(n).padStart(2, '0');
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = (s: string) => { const [a, b, c] = s.split('-').map(Number); return new Date(a, b - 1, c); };
export const addD = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const monday = (d: Date) => addD(d, -((d.getDay() + 6) % 7));
export const DOW = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
export const COLORS = ['#2f6fed', '#e5393f', '#1faa6b', '#f0a020', '#8a5cf6', '#e0579b'];
export const TYPES = ['Công việc', 'Giỗ', 'Sinh nhật', 'Kỷ niệm', 'Khác'];
export const PRIO = ['Thấp', 'Vừa', 'Cao'];
