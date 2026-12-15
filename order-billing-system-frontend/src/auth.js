function parseTokenPayload(token) {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;

  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = atob(base64);
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function normalizeRole(rawRole) {
  if (!rawRole) return "CUSTOMER";
  const upper = String(rawRole).trim().toUpperCase().replace(/^ROLE_/, "");
  if (upper === "USER") return "CUSTOMER";
  if (upper === "ADMIN" || upper === "CASHIER" || upper === "CUSTOMER") {
    return upper;
  }
  return "CUSTOMER";
}

export function getUserRole() {
  const token = localStorage.getItem("token");
  const payload = parseTokenPayload(token);
  if (!payload) return null;
  return normalizeRole(payload.role);
}

export function getUsername() {
  const token = localStorage.getItem("token");
  const payload = parseTokenPayload(token);
  return payload?.sub || "";
}

export function getDefaultRoute(role) {
  if (role === "ADMIN") return "/dashboard";
  if (role === "CUSTOMER") return "/products";
  return "/place-order";
}
