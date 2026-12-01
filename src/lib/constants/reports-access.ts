/**
 * Reports Page Access Restriction
 * Only the CEO account is authorized to access the Reports module:
 * - CEO (brand360s.developer2@gmail.com, ID: 8c868c12...)
 * No other team members (including Yogeetha, Adhithya, Jayasakthi) can view Reports.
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

  // Explicitly deny all non-CEO team members
  if (
    email === "growth.brand360s@gmail.com" ||
    email.includes("growth.brand360s") ||
    id.startsWith("36d21eba") ||
    name.includes("yogeetha") ||
    email === "sr.consultant.brand360s@gmail.com" ||
    email === "consultant.brand360s@gmail.com" ||
    name.includes("adhithya") ||
    name.includes("jayasakthi")
  ) {
    return false;
  }

  // CEO / Admin only
  const isCeoOrAdmin =
    role === "admin" ||
    role === "administrator" ||
    email === "brand360s.developer2@gmail.com" ||
    email.includes("brand360s.developer2") ||
    email.includes("admin") ||
    id.startsWith("8c868c12") ||
    name === "ceo" ||
    email === "admin@brand360s.com" ||
    email === "admin@brand360s.co";

  return isCeoOrAdmin;
}
