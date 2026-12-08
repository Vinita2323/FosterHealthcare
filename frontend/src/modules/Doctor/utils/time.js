export const iso = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
export const fromMin = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const fmtTime = (t) => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`; };
export const fmtDate = (s, opts = { weekday: 'short', day: 'numeric', month: 'short' }) => new Date(`${s}T00:00:00`).toLocaleDateString('en-IN', opts);
export const fmtDateTime = (ts) => new Date(ts).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
export const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
export const DAYS = [['mon', 'Mon'], ['tue', 'Tue'], ['wed', 'Wed'], ['thu', 'Thu'], ['fri', 'Fri'], ['sat', 'Sat'], ['sun', 'Sun']];
export const dayKey = (s) => DAYS[(new Date(`${s}T00:00:00`).getDay() + 6) % 7][0];

/** Slots for one day: working range split by duration + buffer, skipping breaks. Never overlapping by construction. */
export const buildSlots = (day, duration, buffer, breaks = []) => {
  if (!day?.on) return [];
  const out = [];
  const end = toMin(day.end);
  for (let s = toMin(day.start); s + duration <= end; s += duration + buffer) {
    const clash = breaks.some((b) => s < toMin(b.end) && s + duration > toMin(b.start));
    if (!clash) out.push(fromMin(s));
  }
  return out;
};
