import { buildSlots, dayKey, fmtDate, fmtTime, iso, toMin } from './time';

/** Returns an error string, or '' when the schedule is valid. Also checks it against confirmed bookings. */
export const validateAvailability = (av, appointments) => {
  if (!(av.duration >= 5 && av.duration <= 120)) return 'Appointment length must be between 5 and 120 minutes.';
  if (!(av.buffer >= 0 && av.buffer <= 60)) return 'Buffer must be between 0 and 60 minutes.';
  for (const [k, d] of Object.entries(av.days)) {
    if (!d.on) continue;
    if (toMin(d.end) <= toMin(d.start)) return `${k.toUpperCase()}: the end time must be after the start time.`;
    if (toMin(d.end) - toMin(d.start) < av.duration) return `${k.toUpperCase()}: the working range is shorter than one appointment.`;
  }
  const bs = [...av.breaks].sort((a, b) => toMin(a.start) - toMin(b.start));
  for (let i = 0; i < bs.length; i += 1) {
    if (toMin(bs[i].end) <= toMin(bs[i].start)) return 'A break must end after it starts.';
    if (i > 0 && toMin(bs[i].start) < toMin(bs[i - 1].end)) return 'Breaks cannot overlap each other.';
  }
  const seen = new Set();
  for (const l of av.leaves) {
    if (!l.date) return 'Choose a date for each leave.';
    if (seen.has(l.date)) return `Leave on ${fmtDate(l.date)} is added twice.`;
    seen.add(l.date);
  }
  const today = iso(new Date());
  const clashes = appointments.filter((a) => a.date >= today && ['confirmed', 'requested'].includes(a.status)).filter((a) => {
    if (av.leaves.some((l) => l.date === a.date)) return true;
    return !buildSlots(av.days[dayKey(a.date)], av.duration, av.buffer, av.breaks).includes(a.time);
  });
  if (clashes.length) {
    const a = clashes[0];
    return `This change would clash with ${clashes.length === 1 ? 'a booking' : `${clashes.length} bookings`}: ${a.patient.name} on ${fmtDate(a.date)} at ${fmtTime(a.time)}. Move or cancel it first.`;
  }
  return '';
};
