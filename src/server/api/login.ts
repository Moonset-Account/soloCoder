import { redirect } from "@solidjs/router";
import { prisma } from "../db";
import { createUserSession, logout } from "../session";

export async function login(email: string) {
  if (!email) {
    throw new Error("请输入邮箱地址");
  }

  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    throw new Error("用户不存在，请检查邮箱地址");
  }

  return createUserSession(user.id, user.role);
}

export { logout };
