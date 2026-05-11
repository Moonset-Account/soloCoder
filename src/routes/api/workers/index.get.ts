import { routeLoader$ } from '@builder.io/qwik-city';
import { getWorkers } from '~/lib/services/authService';
import { initializeDatabase } from '~/lib/db';

export const useWorkersLoader = routeLoader$(() => {
  initializeDatabase();
  const workers = getWorkers();
  return { workers };
});

export default function () {
  return null;
}
