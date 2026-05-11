import { routeLoader$ } from '@builder.io/qwik-city';
import { getTaskById, getTaskLogs, updateTaskStatus, updateTaskPriority, reorderQueue, assignWorkstation } from '~/lib/services/taskService';
import { initializeDatabase } from '~/lib/db';
import type { TaskStatus } from '~/lib/types';

export const useTaskDetailLoader = routeLoader$(({ params }) => {
  initializeDatabase();
  
  const taskId = parseInt(params.id);
  const task = getTaskById(taskId);
  const logs = task ? getTaskLogs(taskId) : [];
  
  return {
    task,
    logs,
  };
});

export const useUpdateStatusAction = routeAction$((data) => {
  initializeDatabase();
  
  const taskId = parseInt(data.taskId as string);
  const newStatus = data.status as TaskStatus;
  const userId = data.userId ? parseInt(data.userId as string) : undefined;
  const notes = data.notes as string | undefined;
  
  return updateTaskStatus(taskId, newStatus, userId, notes);
}, 'updateStatus');

export const useUpdatePriorityAction = routeAction$((data) => {
  initializeDatabase();
  
  const taskId = parseInt(data.taskId as string);
  const priority = parseInt(data.priority as string);
  
  return updateTaskPriority(taskId, priority);
}, 'updatePriority');

export const useReorderAction = routeAction$((data) => {
  initializeDatabase();
  
  const taskId = parseInt(data.taskId as string);
  const newOrder = parseInt(data.newOrder as string);
  
  return reorderQueue(taskId, newOrder);
}, 'reorder');

export const useAssignWorkstationAction = routeAction$((data) => {
  initializeDatabase();
  
  const taskId = parseInt(data.taskId as string);
  const workstationId = parseInt(data.workstationId as string);
  const workerId = parseInt(data.workerId as string);
  
  return assignWorkstation(taskId, workstationId, workerId);
}, 'assignWorkstation');

export default function () {
  return null;
}
