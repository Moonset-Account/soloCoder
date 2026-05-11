import { prisma } from "../db";
import { getCurrentUser, requireAdmin, requireUser } from "../session";

export async function updateTaskStatus(taskId: string, status: string) {
  await requireUser();
  
  const currentUser = await getCurrentUser();
  if (!currentUser) throw new Error("用户未登录");
  
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: { order: true },
  });
  
  if (!task) throw new Error("任务不存在");
  
  if (currentUser.role === "EXECUTOR" && task.assigneeId !== currentUser.id) {
    throw new Error("无权操作此任务");
  }
  
  const updateData: any = { status };
  
  if (status === "IN_PROGRESS" && !task.startedAt) {
    updateData.startedAt = new Date();
    if (!task.assigneeId) {
      updateData.assigneeId = currentUser.id;
    }
  }
  
  if (status === "COMPLETED") {
    updateData.completedAt = new Date();
    if (task.startedAt) {
      const actualMinutes = Math.round((new Date().getTime() - new Date(task.startedAt).getTime()) / 60000);
      updateData.actualTime = actualMinutes;
    }
  }
  
  const updatedTask = await prisma.task.update({
    where: { id: taskId },
    data: updateData,
    include: { order: true },
  });
  
  await prisma.processLog.create({
    data: {
      orderId: task.orderId,
      taskType: task.processType,
      action: `任务状态变更为 ${status}`,
      operator: currentUser.name,
    },
  });
  
  const orderTasks = await prisma.task.findMany({
    where: { orderId: task.orderId },
    select: { status: true },
  });
  
  const allCompleted = orderTasks.every(t => t.status === "COMPLETED" || t.status === "SKIPPED");
  const anyInProgress = orderTasks.some(t => t.status === "IN_PROGRESS");
  
  if (allCompleted) {
    await prisma.order.update({
      where: { id: task.orderId },
      data: { status: "READY" },
    });
  } else if (anyInProgress && updatedTask.order.status === "PENDING") {
    await prisma.order.update({
      where: { id: task.orderId },
      data: { status: "IN_PRODUCTION" },
    });
  }
  
  return updatedTask;
}

export async function assignTask(taskId: string, userId: string) {
  await requireAdmin();
  
  const task = await prisma.task.update({
    where: { id: taskId },
    data: { assigneeId: userId },
    include: { assignee: true, order: true },
  });
  
  const currentUser = await getCurrentUser();
  
  await prisma.processLog.create({
    data: {
      orderId: task.orderId,
      taskType: task.processType,
      action: `任务分配给 ${task.assignee?.name}`,
      operator: currentUser?.name || "系统",
    },
  });
  
  return task;
}

export async function batchUpdateTasks(taskIds: string[], status: string) {
  await requireUser();
  
  const currentUser = await getCurrentUser();
  if (!currentUser) throw new Error("用户未登录");
  
  const results = [];
  
  for (const taskId of taskIds) {
    try {
      const result = await updateTaskStatus(taskId, status);
      results.push({ taskId, success: true, result });
    } catch (error) {
      results.push({ taskId, success: false, error: (error as Error).message });
    }
  }
  
  return results;
}

export async function batchAssignTasks(taskIds: string[], userId: string) {
  await requireAdmin();
  
  const currentUser = await getCurrentUser();
  
  const results = [];
  
  for (const taskId of taskIds) {
    try {
      const task = await prisma.task.update({
        where: { id: taskId },
        data: { assigneeId: userId },
        include: { assignee: true, order: true },
      });
      
      await prisma.processLog.create({
        data: {
          orderId: task.orderId,
          taskType: task.processType,
          action: `任务分配给 ${task.assignee?.name}`,
          operator: currentUser?.name || "系统",
        },
      });
      
      results.push({ taskId, success: true, result: task });
    } catch (error) {
      results.push({ taskId, success: false, error: (error as Error).message });
    }
  }
  
  return results;
}

export async function updateTaskNotes(taskId: string, notes: string) {
  await requireUser();
  
  const currentUser = await getCurrentUser();
  
  const task = await prisma.task.update({
    where: { id: taskId },
    data: { notes },
  });
  
  await prisma.processLog.create({
    data: {
      orderId: task.orderId,
      taskType: task.processType,
      action: `任务备注更新`,
      operator: currentUser?.name || "系统",
    },
  });
  
  return task;
}
