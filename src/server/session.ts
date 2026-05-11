import { redirect } from "@solidjs/router";
import { prisma } from "./db";

const SESSION_COOKIE = "printshop_session";
const SESSION_SECRET = process.env.SESSION_SECRET || "printshop-secret-key";

export async function createUserSession(userId: string, role: string) {
  document.cookie = `${SESSION_COOKIE}=${userId}-${role}; path=/; max-age=2592000; SameSite=Lax`;
  return redirect("/");
}

export async function getUserSession() {
  if (typeof document === "undefined") {
    return null;
  }
  
  const cookies = document.cookie.split(";");
  for (const cookie of cookies) {
    const [name, value] = cookie.trim().split("=");
    if (name === SESSION_COOKIE && value) {
      const parts = value.split("-");
      if (parts.length >= 2) {
        return {
          userId: parts[0],
          role: parts.slice(1).join("-")
        };
      }
    }
  }
  return null;
}

export async function getCurrentUser() {
  "use server";
  
  const session = await getUserSession();
  if (!session) return null;
  
  return await prisma.user.findUnique({
    where: { id: session.userId },
  });
}

export async function requireUser() {
  "use server";
  
  const user = await getCurrentUser();
  if (!user) throw redirect("/login");
  return user;
}

export async function requireAdmin() {
  "use server";
  
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") throw redirect("/login");
  return user;
}

export async function logout() {
  "use server";
  
  document.cookie = `${SESSION_COOKIE}=; path=/; max-age=0`;
  return redirect("/login");
}
