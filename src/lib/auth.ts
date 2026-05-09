import { users } from "~/db/schema";
import type { User } from "~/db/schema";

export const CURRENT_USER_KEY = "current_user";

export function getCurrentUser(): User {
  return {
    id: "user-1",
    name: "管理员",
    email: "admin@example.com",
    role: "admin",
    createdAt: new Date(),
  };
}

export function getUsers(): User[] {
  return [
    {
      id: "user-1",
      name: "管理员",
      email: "admin@example.com",
      role: "admin",
      createdAt: new Date(),
    },
    {
      id: "user-2",
      name: "张三",
      email: "zhangsan@example.com",
      role: "user",
      createdAt: new Date(),
    },
    {
      id: "user-3",
      name: "李四",
      email: "lisi@example.com",
      role: "user",
      createdAt: new Date(),
    },
  ];
}

export function isAdmin(user: User): boolean {
  return user.role === "admin";
}
