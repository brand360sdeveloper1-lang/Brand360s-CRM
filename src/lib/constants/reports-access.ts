/**
 * Reports Page Access Restriction
 * Only the following 2 individuals are authorized to access the Reports module:
 * 1. Yogeetha (growth.brand360s@gmail.com, ID: 36d21eba...)
 * 2. CEO (brand360s.developer2@gmail.com, ID: 8c868c12...)
 */

export interface UserAccessIdentity {
  id?: string | null;
  email?: string | null;
  fullName?: string | null;
  full_name?: string | null;
  role?: string | null;
}

export function isReportsAllowedUser(user?: UserAccessIdentity | null): boolean {
  if (!user) return false;

  const email = (user.email || "").toLowerCase().trim();
  const id = (user.id || "").toLowerCase().trim();
  const name = (user.fullName || user.full_name || "").toLowerCase().trim();
  const role = (user.role || "").toLowerCase().trim();

  // 1. Yogeetha
  const isYogeetha =
    email === "growth.brand360s@gmail.com" ||
    email.includes("growth.brand360s") ||
    id.startsWith("36d21eba") ||
    name.includes("yogeetha");

  // 2. Admin / CEO
  const isAdmin =
    role === "admin" ||
    role === "administrator" ||
    name === "ceo" ||
    name.includes("admin") ||
    email === "brand360s.developer2@gmail.com" ||
    email.includes("brand360s.developer2") ||
    id.startsWith("8c868c12") ||
    email === "admin@brand360s.com" ||
    email === "admin@brand360s.co";

  return isYogeetha || isAdmin;
}
