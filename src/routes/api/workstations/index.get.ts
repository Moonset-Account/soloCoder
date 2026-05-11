import { routeLoader$, routeAction$ } from '@builder.io/qwik-city';
import { getAllWorkstations, updateWorkstationStatus, releaseWorkstation, getAvailableWorkstations } from '~/lib/services/workstationService';
import { initializeDatabase } from '~/lib/db';
import type { WorkstationStatus } from '~/lib/types';

export const useWorkstationsLoader = routeLoader$(({ query }) => {
  initializeDatabase();
  
  const availableOnly = query.get('available') === 'true';
  const workstations = availableOnly ? getAvailableWorkstations() : getAllWorkstations();
  
  return { workstations };
});

export const useUpdateWorkstationStatusAction = routeAction$((data) => {
  initializeDatabase();
  
  const id = parseInt(data.id as string);
  const status = data.status as WorkstationStatus;
  
  return updateWorkstationStatus(id, status);
}, 'updateWorkstationStatus');

export const useReleaseWorkstationAction = routeAction$((data) => {
  initializeDatabase();
  
  const id = parseInt(data.id as string);
  
  return releaseWorkstation(id);
}, 'releaseWorkstation');

export default function () {
  return null;
}
