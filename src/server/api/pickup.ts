import { prisma } from "../db";
import { getCurrentUser, requireAdmin, requireUser } from "../session";

export interface PickupFilters {
  status?: string;
  search?: string;
  sortBy?: "createdAt" | "notifiedAt" | "pickedUpAt";
  sortOrder?: "asc" | "desc";
}

function generatePickupCode(): string {
  const chars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  let result = "";
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export async function getPickupList(filters: PickupFilters = {}) {
  await requireUser();
  
  const where: any = {
    order: {
      status: { in: ["READY", "COMPLETED"] },
    },
  };
  
  if (filters.status) {
    where.status = filters.status;
  }
  
  if (filters.search) {
    where.order = {
      ...where.order,
      OR: [
        { orderNumber: { contains: filters.search } },
        { title: { contains: filters.search } },
        { customer: { name: { contains: filters.search } } },
      ],
    };
  }
  
  const orderBy: any = {};
  if (filters.sortBy) {
    orderBy[filters.sortBy] = filters.sortOrder || "desc";
  } else {
    orderBy.createdAt = "desc";
  }
  
  return prisma.pickupInfo.findMany({
    where,
    include: {
      order: {
        include: {
          customer: true,
        },
      },
    },
    orderBy,
  });
}

export async function sendPickupNotification(orderId: string) {
  await requireAdmin();
  
  const currentUser = await getCurrentUser();
  
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { customer: true, pickupInfo: true },
  });
  
  if (!order) {
    throw new Error("订单不存在");
  }
  
  if (order.status !== "READY") {
    throw new Error("订单尚未完成生产");
  }
  
  let pickupInfo;
  
  if (order.pickupInfo) {
    pickupInfo = await prisma.pickupInfo.update({
      where: { id: order.pickupInfo.id },
      data: {
        status: "NOTIFIED",
        notifiedAt: new Date(),
      },
    });
  } else {
    pickupInfo = await prisma.pickupInfo.create({
      data: {
        orderId: order.id,
        status: "NOTIFIED",
        notifiedAt: new Date(),
        pickupCode: generatePickupCode(),
      },
    });
  }
  
  await prisma.notification.create({
    data: {
      orderId: order.id,
      type: "READY_FOR_PICKUP",
      title: "取货通知已发送",
      message: `订单 ${order.orderNumber} 已完成，取货码：${pickupInfo.pickupCode}`,
    },
  });
  
  await prisma.processLog.create({
    data: {
      orderId: order.id,
      taskType: "QC",
      action: `发送取货通知，取货码：${pickupInfo.pickupCode}`,
      operator: currentUser?.name || "系统",
    },
  });
  
  return pickupInfo;
}

export async function acknowledgePickup(pickupInfoId: string) {
  await requireAdmin();
  
  const currentUser = await getCurrentUser();
  
  const pickupInfo = await prisma.pickupInfo.findUnique({
    where: { id: pickupInfoId },
    include: { order: { include: { customer: true } } },
  });
  
  if (!pickupInfo) {
    throw new Error("取货信息不存在");
  }
  
  const updatedPickupInfo = await prisma.pickupInfo.update({
    where: { id: pickupInfoId },
    data: {
      status: "ACKNOWLEDGED",
      acknowledgedAt: new Date(),
    },
  });
  
  await prisma.processLog.create({
    data: {
      orderId: pickupInfo.orderId,
      taskType: "QC",
      action: "客户已确认收到取货通知",
      operator: currentUser?.name || "系统",
    },
  });
  
  return updatedPickupInfo;
}

export async function confirmPickup(pickupInfoId: string, customerNotes?: string) {
  await requireAdmin();
  
  const currentUser = await getCurrentUser();
  
  const pickupInfo = await prisma.pickupInfo.findUnique({
    where: { id: pickupInfoId },
    include: { order: { include: { customer: true } } },
  });
  
  if (!pickupInfo) {
    throw new Error("取货信息不存在");
  }
  
  const updatedPickupInfo = await prisma.pickupInfo.update({
    where: { id: pickupInfoId },
    data: {
      status: "PICKED_UP",
      pickedUpAt: new Date(),
      acknowledgedAt: pickupInfo.acknowledgedAt || new Date(),
      customerNotes,
    },
  });
  
  await prisma.order.update({
    where: { id: pickupInfo.orderId },
    data: {
      status: "COMPLETED",
    },
  });
  
  await prisma.processLog.create({
    data: {
      orderId: pickupInfo.orderId,
      taskType: "QC",
      action: `订单已完成取货${customerNotes ? `，客户备注：${customerNotes}` : ""}`,
      operator: currentUser?.name || "系统",
    },
  });
  
  return updatedPickupInfo;
}

export async function updatePickupNotes(pickupInfoId: string, notes: string) {
  await requireUser();
  
  const currentUser = await getCurrentUser();
  
  const pickupInfo = await prisma.pickupInfo.update({
    where: { id: pickupInfoId },
    data: { internalNotes: notes },
    include: { order: true },
  });
  
  await prisma.processLog.create({
    data: {
      orderId: pickupInfo.orderId,
      taskType: "QC",
      action: "取货备注更新",
      operator: currentUser?.name || "系统",
    },
  });
  
  return pickupInfo;
}

export async function getPickupHistory() {
  await requireUser();
  
  return prisma.pickupInfo.findMany({
    where: {
      status: "PICKED_UP",
    },
    include: {
      order: {
        include: {
          customer: true,
        },
      },
    },
    orderBy: {
      pickedUpAt: "desc",
    },
  });
}

export async function getPendingPickups() {
  await requireUser();
  
  return prisma.pickupInfo.findMany({
    where: {
      status: { in: ["PENDING", "NOTIFIED", "ACKNOWLEDGED"] },
    },
    include: {
      order: {
        include: {
          customer: true,
        },
      },
    },
    orderBy: {
      createdAt: "asc",
    },
  });
}
