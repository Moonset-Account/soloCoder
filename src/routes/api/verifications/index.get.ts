import { routeLoader$, routeAction$ } from '@builder.io/qwik-city';
import { getVerifications, refundVerification } from '~/lib/services/memberService';
import { initializeDatabase } from '~/lib/db';

export const useVerificationsLoader = routeLoader$(({ query }) => {
  initializeDatabase();
  
  const filters: any = {};
  if (query.get('status')) filters.status = query.get('status');
  if (query.get('startDate')) filters.startDate = query.get('startDate');
  if (query.get('endDate')) filters.endDate = query.get('endDate');
  if (query.get('memberId')) filters.memberId = parseInt(query.get('memberId')!);
  
  const verifications = getVerifications(filters);
  return { verifications };
});

export const useRefundAction = routeAction$((data) => {
  initializeDatabase();
  
  const id = parseInt(data.id as string);
  const notes = data.notes as string | undefined;
  
  return refundVerification(id, notes);
}, 'refundVerification');

export default function () {
  return null;
}
