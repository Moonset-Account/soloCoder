import { routeAction$ } from '@builder.io/qwik-city';
import { createTask } from '~/lib/services/taskService';
import { initializeDatabase } from '~/lib/db';

export const useCreateTaskAction = routeAction$((data) => {
  initializeDatabase();
  
  const result = createTask({
    member_id: parseInt(data.member_id as string),
    service_type: data.service_type as string,
    priority: data.priority ? parseInt(data.priority as string) : 0,
    notes: data.notes as string | undefined,
    estimated_duration: data.estimated_duration ? parseInt(data.estimated_duration as string) : 30,
  });
  
  return result;
}, 'createTask');

export default function () {
  return null;
}
