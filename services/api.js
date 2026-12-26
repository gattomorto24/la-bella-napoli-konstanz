/* Shared transport. No credentials are persisted; the server owns authentication. */
(function (root) {
  class ApiError extends Error {
    constructor(code, status = 0, details = {}) {
      super(code);
      this.code = code;
      this.status = status;
      this.details = details;
    }
  }
  class Api {
    constructor(config) {
      this.config = config;
      this.csrf = "";
    }
    async request(path, { method = "GET", body, key, admin = false } = {}) {
      const c = this.config;
      if (c.MODE !== "production" || !c.API_BASE_URL)
        throw new ApiError("configuration");
      const url = new URL(c.API_BASE_URL);
      if (
        url.protocol !== "https:" &&
        !["localhost", "127.0.0.1"].includes(url.hostname)
      )
        throw new ApiError("configuration");
      const abort = new AbortController(),
        timer = setTimeout(() => abort.abort(), c.TIMEOUT_MS || 12000);
      try {
        const headers = { Accept: "application/json" };
        if (body !== undefined) headers["Content-Type"] = "application/json";
        if (key) headers["Idempotency-Key"] = key;
        if (
          admin &&
          method !== "GET" &&
          path !== "/v1/auth/login" &&
          !this.csrf
        )
          throw new ApiError("forbidden", 403);
        if (admin && method !== "GET" && this.csrf)
          headers["X-CSRF-Token"] = this.csrf;
        const response = await fetch(c.API_BASE_URL.replace(/\/$/, "") + path, {
          method,
          headers,
          body: body === undefined ? undefined : JSON.stringify(body),
          credentials: admin ? "include" : "omit",
          signal: abort.signal,
          cache: "no-store",
        });
        let data;
        try {
          data = await response.json();
        } catch {
          throw new ApiError("response", response.status);
        }
        if (!response.ok)
          throw new ApiError(
            {
              400: "validation",
              401: "unauthorized",
              403: "forbidden",
              404: "missing",
              409: "conflict",
              429: "rate",
              500: "server",
              503: "server",
            }[response.status] || "server",
            response.status,
            { ...data, retryAfter: response.headers.get("Retry-After") },
          );
        if (!data || data.success !== true)
          throw new ApiError("response", response.status);
        return data;
      } catch (error) {
        if (error instanceof ApiError) throw error;
        throw new ApiError(error.name === "AbortError" ? "timeout" : "network");
      } finally {
        clearTimeout(timer);
      }
    }
    async login(code) {
      const data = await this.request("/v1/auth/login", {
        method: "POST",
        body: { code },
        admin: true,
      });
      if (!data.csrfToken) throw new ApiError("response");
      this.csrf = data.csrfToken;
      try {
        await this.session();
      } catch (error) {
        this.csrf = "";
        if (error.status === 401) throw new ApiError("cookies", 401);
        throw error;
      }
      return data;
    }
    async session() {
      const data = await this.request("/v1/auth/session", { admin: true });
      if (!data.csrfToken) throw new ApiError("response");
      this.csrf = data.csrfToken;
      return data;
    }
    async logout() {
      await this.request("/v1/auth/logout", { method: "POST", admin: true });
      this.csrf = "";
    }
    admin(path, method = "GET", body, key) {
      return this.request("/v1/admin/" + path, {
        method,
        body,
        key,
        admin: true,
      });
    }
    health() {
      return this.request("/v1/health");
    }
    availability(date, partySize) {
      return this.request(
        "/v1/availability?" + new URLSearchParams({ date, partySize }),
      );
    }
    createReservation(body, key) {
      return this.request("/v1/reservations", { method: "POST", body, key });
    }
  }
  root.LBN_API = { Api, ApiError };
})(globalThis);
