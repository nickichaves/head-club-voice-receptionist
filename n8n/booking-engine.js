// Tennis court booking engine (demo). Stores bookings in workflow static data.
const store = $getWorkflowStaticData('global');
if (!store.bookings) {
  // Seed a few bookings so the demo shows a "full slot" case
  store.bookings = [
    { id: 'HC-1001', court: 'Court 1', date: null, weekdaySeed: 6, time: '10:00', name: 'Rui' },
    { id: 'HC-1002', court: 'Court 2', date: null, weekdaySeed: 6, time: '10:00', name: 'Ana' },
  ];
  store.seq = 1002;
}

const COURTS = ['Court 1', 'Court 2'];
const OPEN = 8, CLOSE = 22; // 1-hour slots from 08:00 to 21:00

const WEEKDAYS = {
  domingo: 0, sunday: 0, segunda: 1, 'segunda-feira': 1, monday: 1, terca: 2, 'terça': 2, 'terça-feira': 2, 'terca-feira': 2, tuesday: 2,
  quarta: 3, 'quarta-feira': 3, wednesday: 3, quinta: 4, 'quinta-feira': 4, thursday: 4, sexta: 5, 'sexta-feira': 5, friday: 5,
  sabado: 6, 'sábado': 6, saturday: 6,
};

const today = new Date();
today.setUTCHours(0, 0, 0, 0);
const iso = (d) => d.toISOString().slice(0, 10);
const nextWeekday = (wd) => {
  const d = new Date(today);
  let diff = (wd - d.getUTCDay() + 7) % 7;
  if (diff === 0) diff = 7;
  d.setUTCDate(d.getUTCDate() + diff);
  return iso(d);
};

// Resolve seeded bookings to the coming Saturday
for (const b of store.bookings) if (!b.date && b.weekdaySeed !== undefined) b.date = nextWeekday(b.weekdaySeed);

function parseDate(raw) {
  if (!raw) return null;
  const s = String(raw).trim().toLowerCase();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  if (s === 'hoje' || s === 'today') return iso(today);
  if (s === 'amanhã' || s === 'amanha' || s === 'tomorrow') { const d = new Date(today); d.setUTCDate(d.getUTCDate() + 1); return iso(d); }
  if (WEEKDAYS[s] !== undefined) return nextWeekday(WEEKDAYS[s]);
  const t = Date.parse(s);
  return isNaN(t) ? null : iso(new Date(t));
}

function parseTime(raw) {
  if (!raw) return null;
  const m = String(raw).trim().toLowerCase().match(/^(\d{1,2})(?:[:h](\d{2}))?/);
  if (!m) return null;
  const h = Number(m[1]);
  if (h < OPEN || h >= CLOSE) return null;
  return `${String(h).padStart(2, '0')}:00`;
}

const freeCourts = (date, time) => COURTS.filter((c) => !store.bookings.some((b) => b.date === date && b.time === time && b.court === c));

const body = $input.first().json.body ?? $input.first().json;
const action = String(body.action || 'book').toLowerCase();
const date = parseDate(body.date);
const time = parseTime(body.time);
const name = (body.name || '').toString().trim();

if (!date) return [{ json: { ok: false, message: 'I could not understand the date. Ask the caller for a day of the week or a date.' } }];
if (!time) return [{ json: { ok: false, message: `The club is open from ${OPEN}:00 to ${CLOSE}:00. Ask the caller for a time in that range.` } }];

const free = freeCourts(date, time);

if (free.length === 0) {
  const h = Number(time.slice(0, 2));
  const alternatives = [];
  for (const delta of [1, -1, 2, -2, 3]) {
    const hh = h + delta;
    if (hh < OPEN || hh >= CLOSE) continue;
    const t = `${String(hh).padStart(2, '0')}:00`;
    if (freeCourts(date, t).length) alternatives.push(t);
    if (alternatives.length === 3) break;
  }
  return [{ json: { ok: false, available: false, date, time, alternatives, message: `No courts free on ${date} at ${time}. Offer these times instead: ${alternatives.join(', ')}.` } }];
}

if (action === 'check') {
  return [{ json: { ok: true, available: true, date, time, free_courts: free, message: `${free.length} court(s) free on ${date} at ${time}.` } }];
}

if (!name) return [{ json: { ok: false, message: "Ask for the caller's name before booking." } }];

store.seq = (store.seq || 1000) + 1;
const booking = { id: `HC-${store.seq}`, court: free[0], date, time, name, players: Number(body.players) || 2, created_at: new Date().toISOString() };
store.bookings.push(booking);

return [{ json: { ok: true, booked: true, ...booking, message: `Booked ${booking.court} for ${name} on ${date} at ${time}. Reference ${booking.id}.` } }];
