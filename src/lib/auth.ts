import { cookies } from "next/headers";
import { findUserById, isManagerRole, type UserRole } from "./users";

export const SESSION_COOKIE_NAME = "crystal_session";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department: string;
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as { id?: string };
    if (!parsed.id) return null;

    // Always resolve against the hardcoded user table so cookie tampering cannot escalate roles.
    const user = findUserById(parsed.id);
    if (!user) return null;

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
    };
  } catch {
    return null;
  }
}

export async function requireManagerSession(): Promise<SessionUser | null> {
  const user = await getSessionUser();
  if (!user || !isManagerRole(user.role)) return null;
  return user;
}
