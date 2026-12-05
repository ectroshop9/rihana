// ملف مركزي لكل دوال المصادقة
// يستخدمه المتصفح والخادم معاً

export interface AuthUser {
  id: string;
  username: string;
  full_name?: string;
  phone?: string;
  points_balance?: number;
}

// دوال المتصفح (تستدعي API Routes)
export async function registerUser(username: string, password: string) {
  const res = await fetch("/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  return res.json();
}

export async function loginUser(username: string, password: string) {
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  return { ok: res.ok, data: await res.json() };
}

export async function logoutUser() {
  await fetch("/api/auth/logout", { method: "POST" });
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    const res = await fetch("/api/auth/me", { cache: "no-store" });
    const data = await res.json();
    return data.user;
  } catch {
    return null;
  }
}
