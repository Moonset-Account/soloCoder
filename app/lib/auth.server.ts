import { createCookieSessionStorage, redirect } from "react-router";
import prisma from "~/lib/prisma";
import type { User } from "@prisma/client";

const SESSION_SECRET = process.env.SESSION_SECRET || "mold-factory-secret-key";

const sessionStorage = createCookieSessionStorage({
  cookie: {
    name: "mold_factory_session",
    secrets: [SESSION_SECRET],
    sameSite: "lax",
    path: "/",
    httpOnly: true,
    maxAge: 60 * 60 * 24 * 7,
  },
});

export type UserWithRole = Omit<User, "password"> & { role: string };

export async function createUserSession(userId: string, redirectTo: string = "/") {
  const session = await sessionStorage.getSession();
  session.set("userId", userId);
  return redirect(redirectTo, {
    headers: {
      "Set-Cookie": await sessionStorage.commitSession(session),
    },
  });
}

export async function getUserSession(request: Request) {
  return sessionStorage.getSession(request.headers.get("Cookie"));
}

export async function getCurrentUser(request: Request): Promise<UserWithRole | null> {
  const session = await getUserSession(request);
  const userId = session.get("userId");
  if (!userId) return null;
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return null;
  const { password: _password, ...userWithoutPassword } = user;
  return userWithoutPassword as UserWithRole;
}

export async function destroyUserSession(request: Request) {
  const session = await getUserSession(request);
  return redirect("/login", {
    headers: {
      "Set-Cookie": await sessionStorage.destroySession(session),
    },
  });
}

export async function requireUser(request: Request, redirectTo: string = new URL(request.url).pathname) {
  const user = await getCurrentUser(request);
  if (!user) {
    const searchParams = new URLSearchParams([["redirectTo", redirectTo]]);
    throw redirect(`/login?${searchParams}`);
  }
  return user;
}

export async function requireRole(request: Request, roles: string[]) {
  const user = await requireUser(request);
  if (!roles.includes(user.role)) {
    throw redirect("/");
  }
  return user;
}

export const roleLabels: Record<string, string> = {
  ADMIN: "管理员",
  WAREHOUSE: "仓储人员",
  OPERATOR: "执行人员",
};

export const canManageInbound = (role: string) =>
  role === "ADMIN" || role === "WAREHOUSE";

export const canManageReceipt = (role: string) =>
  role === "ADMIN" || role === "WAREHOUSE" || role === "OPERATOR";

export const canApproveReceipt = (role: string) =>
  role === "ADMIN" || role === "WAREHOUSE";

export const canViewAnalytics = (role: string) =>
  role === "ADMIN" || role === "WAREHOUSE";

export const canManageUsers = (role: string) => role === "ADMIN";
