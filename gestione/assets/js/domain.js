export const statuses = [
  "pending",
  "confirmed",
  "seated",
  "completed",
  "cancelled",
  "no_show",
];
export const active = (r) =>
  ["pending", "confirmed", "seated"].includes(r.status);
export const minutes = (t) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};
export const overlap = (a, b) =>
  a.date === b.date &&
  minutes(a.time) < minutes(b.time) + (b.durationMinutes || 90) &&
  minutes(b.time) < minutes(a.time) + (a.durationMinutes || 90);
export function today() {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Berlin",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    })
      .formatToParts(new Date())
      .map((x) => [x.type, x.value]),
  );
  return `${p.year}-${p.month}-${p.day}`;
}
export function addDays(date, n) {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export function openHours(date, settings) {
  const ex = settings.hours.exceptions.find((x) => x.date === date);
  return ex
    ? ex.closed
      ? null
      : ex.open
    : settings.hours.week[new Date(date + "T12:00:00Z").getUTCDay()];
}
export function validateReservation(r) {
  return (
    r.customer?.name?.trim().length >= 2 &&
    /^\+?[\d\s()/.-]{6,30}$/.test(r.customer.phone) &&
    (!r.customer.email ||
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.customer.email)) &&
    /^\d{4}-\d{2}-\d{2}$/.test(r.date) &&
    /^([01]\d|2[0-3]):[0-5]\d$/.test(r.time) &&
    Number.isInteger(r.partySize) &&
    r.partySize > 0 &&
    r.partySize <= 20 &&
    ["any", "indoor", "terrace"].includes(r.seatingPreference) &&
    statuses.includes(r.status)
  );
}
export function tableState(table, date, time, reservations) {
  if (!table.enabled) return { state: "unavailable" };
  const matches = reservations.filter(
    (r) =>
      active(r) &&
      r.tableId === table.id &&
      overlap(r, { date, time, durationMinutes: 90 }),
  );
  return {
    state: matches.some((r) => r.status === "seated")
      ? "occupied"
      : matches.length
        ? "reserved"
        : "available",
    reservations: matches,
  };
}
