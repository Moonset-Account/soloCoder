import { prisma } from "../db";
import { getCurrentUser, requireAdmin, requireUser } from "../session";

export interface OrderFilters {
  status?: string;
  customerId?: string;
  priority?: number;
  search?: string;
  sortBy?: "dueDate" | "createdAt" | "priority" | "status";
  sortOrder?: "asc" | "desc";
}

export async function getOrders(filters: OrderFilters = {}) {
  const currentUser = await requireUser();
  
  const where: any = {};
  
  if (filters.status) {
    where.status = filters.status;
  }
  
  if (filters.customerId) {
    where.customerId = filters.customerId;
  }
  
  if (filters.priority !== undefined) {
    where.priority = filters.priority;
  }
  
  if (filters.search) {
    where.OR = [
      { orderNumber: { contains: filters.search } },
      { title: { contains: filters.search } },
      { customer: { name: { contains: filters.search } } },
    ];
  }

  const orderBy: any = {};
  if (filters.sortBy) {
    orderBy[filters.sortBy] = filters.sortOrder || "desc";
  } else {
    orderBy.priority = "desc";
    orderBy.dueDate = "asc";
  }

  return prisma.order.findMany({
    where,
    include: {
      customer: true,
      tasks: {
        include: {
          assignee: true,
        },
        orderBy: { sequence: "asc" },
      },
      pickupInfo: true,
    },
    orderBy,
  });
}

export async function getOrderById(id: string) {
  await requireUser();
  
  return prisma.order.findUnique({
    where: { id },
    include: {
      customer: true,
      tasks: {
        include: {
          assignee: true,
        },
        orderBy: { sequence: "asc" },
      },
      pickupInfo: true,
      processLogs: {
        orderBy: { createdAt: "desc" },
      },
    },
  });
}

export async function updateOrderStatus(orderId: string, status: string) {
  await requireAdmin();
  
  const order = await prisma.order.update({
    where: { id: orderId },
    data: { status },
  });
  
  await prisma.processLog.create({
    data: {
      orderId,
      taskType: "QC",
      action: `订单状态变更为 ${status}`,
      operator: (await getCurrentUser())?.name || "系统",
    },
  });
  
  return order;
}

export async function getWorkload() {
  await requireUser();
  
  const currentUser = await getCurrentUser();
  
  const allTasks = await prisma.task.findMany({
    where: currentUser?.role === "EXECUTOR" 
      ? { assigneeId: currentUser.id }
      : undefined,
    include: {
      order: {
        include: {
          customer: true,
        },
      },
      assignee: true,
    },
    orderBy: {
      order: {
        priority: "desc",
      },
    },
  });
  
  const workers = await prisma.user.findMany({
    where: { role: "EXECUTOR" },
    include: {
      tasks: {
        where: {
          status: { in: ["IN_PROGRESS", "PENDING"] },
        },
      },
    },
  });
  
  return {
    tasks: allTasks,
    workers: workers.map(w => ({
      ...w,
      inProgressCount: w.tasks.filter(t => t.status === "IN_PROGRESS").length,
      pendingCount: w.tasks.filter(t => t.status === "PENDING").length,
    })),
  };
}

export async function getTasksByUser(userId?: string) {
  const currentUser = await requireUser();
  
  const targetUserId = userId || currentUser.id;
  
  return prisma.task.findMany({
    where: {
      assigneeId: targetUserId,
      status: { in: ["PENDING", "IN_PROGRESS"] },
    },
    include: {
      order: {
        include: {
          customer: true,
        },
      },
    },
    orderBy: {
      order: {
        priority: "desc",
        dueDate: "asc",
      },
    },
  });
}
