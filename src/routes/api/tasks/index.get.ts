import { routeLoader$ } from '@builder.io/qwik-city';
import { getTasksWithDetails, getDailyStats, bulkUpdateStatus } from '~/lib/services/taskService';
import { initializeDatabase } from '~/lib/db';
import type { TaskStatus } from '~/lib/types';

export const useTasksLoader = routeLoader$(({ query }) => {
  initializeDatabase();
  
  const status = query.get('status') as TaskStatus | undefined;
  const tasks = getTasksWithDetails(status);
  const stats = getDailyStats();
  
  return {
    tasks,
    stats,
  };
});

export const useBulkUpdateAction = routeAction$((data) => {
  initializeDatabase();
  
  const taskIds = JSON.parse(data.taskIds as string) as number[];
  const newStatus = data.status as TaskStatus;
  const userId = data.userId ? parseInt(data.userId as string) : undefined;
  
  const result = bulkUpdateStatus(taskIds, newStatus, userId);
  
  return result;
}, 'bulkUpdate');

export default function () {
  return null;
}
