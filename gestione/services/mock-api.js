import {
  today,
  active,
  overlap,
  validateReservation,
} from "../assets/js/domain.js";
// Fictional fixtures, memory only. Never imported in production.
export class MockApi {
  constructor() {
    this.auth = false;
    this.settings = {
      hours: structuredClone(window.LBN_CONFIG.hours),
      durationMinutes: 90,
    };
    this.tables = Array.from({ length: 8 }, (_, i) => ({
      id: `demo-table-${i + 1}`,
      name: `T${i + 1}`,
      minCapacity: 1,
      maxCapacity: i < 4 ? 4 : 6,
      area: i < 5 ? "indoor" : "terrace",
      enabled: true,
    }));
    this.reservations = Array.from({ length: 6 }, (_, i) => ({
      id: `demo-${i}`,
      reference: `DEMO-${100 + i}`,
      customer: {
        name: `Demo ${String.fromCharCode(65 + i)}`,
        phone: "+49 000 000000",
        email: null,
      },
      date: today(),
      time: ["17:00", "17:30", "18:00", "19:00", "19:30", "20:00"][i],
      partySize: [2, 4, 3, 2, 6, 4][i],
      seatingPreference: "any",
      tableId: i < 4 ? this.tables[i].id : null,
      notes: "",
      status: [
        "completed",
        "seated",
        "confirmed",
        "pending",
        "confirmed",
        "pending",
      ][i],
      source: "demo",
      createdAt: new Date().toISOString(),
      durationMinutes: 90,
      version: 1,
      history: [],
    }));
    this.keys = new Map();
  }
  async login() {
    this.auth = true;
    return { success: true };
  }
  async session() {
    if (!this.auth) throw new window.LBN_API.ApiError("unauthorized", 401);
    return { success: true };
  }
  async logout() {
    this.auth = false;
  }
  async admin(path, method = "GET", body, key) {
    await this.session();
    await new Promise((resolve) => setTimeout(resolve, 80));
    const [route, query = ""] = path.split("?"),
      [resource, id] = route.split("/");
    const fail = (code, status) => {
      throw new window.LBN_API.ApiError(code, status);
    };
    if (resource === "settings") {
      if (method === "PATCH")
        this.settings = { ...this.settings, ...structuredClone(body) };
      return { success: true, settings: structuredClone(this.settings) };
    }
    if (resource === "dashboard") return { success: true, dashboard: {} };
    const list = resource === "tables" ? this.tables : this.reservations,
      field = resource === "tables" ? "table" : "reservation";
    if (method === "GET") {
      if (id) {
        const item = list.find((x) => x.id === id);
        if (!item) fail("missing", 404);
        return { success: true, [field]: structuredClone(item) };
      }
      const q = new URLSearchParams(query),
        start = q.get("from"),
        end = q.get("to");
      return {
        success: true,
        [resource]: structuredClone(
          list.filter(
            (x) =>
              resource === "tables" ||
              ((!start || x.date >= start) && (!end || x.date <= end)),
          ),
        ),
      };
    }
    if (key && this.keys.has(key)) return structuredClone(this.keys.get(key));
    const old = list.find((x) => x.id === id);
    if (method !== "POST" && !old) fail("missing", 404);
    if (method === "DELETE") {
      if (this.reservations.some((r) => active(r) && r.tableId === id))
        fail("conflict", 409);
      list.splice(list.indexOf(old), 1);
      return { success: true };
    }
    if (old && body.version !== undefined && old.version !== body.version)
      fail("conflict", 409);
    const item = { ...(old || {}), ...structuredClone(body) };
    if (resource === "reservations") {
      if (!validateReservation(item)) fail("validation", 400);
      if (item.tableId && active(item)) {
        const table = this.tables.find((t) => t.id === item.tableId);
        if (
          !table ||
          !table.enabled ||
          item.partySize < table.minCapacity ||
          item.partySize > table.maxCapacity ||
          (item.seatingPreference !== "any" &&
            item.seatingPreference !== table.area) ||
          this.reservations.some(
            (r) =>
              r.id !== id &&
              active(r) &&
              r.tableId === item.tableId &&
              overlap(r, item),
          )
        )
          fail("conflict", 409);
      }
      item.history = [
        ...(old?.history || []),
        { at: new Date().toISOString(), status: item.status },
      ];
    } else if (
      !item.name ||
      item.minCapacity < 1 ||
      item.maxCapacity < item.minCapacity
    )
      fail("validation", 400);
    if (!old)
      Object.assign(item, {
        id: crypto.randomUUID(),
        reference: `DEMO-${crypto.randomUUID().slice(0, 8)}`,
        createdAt: new Date().toISOString(),
      });
    item.version = (old?.version || 0) + 1;
    if (old) list[list.indexOf(old)] = item;
    else list.push(item);
    const result = { success: true, [field]: structuredClone(item) };
    if (key) this.keys.set(key, result);
    return result;
  }
}
