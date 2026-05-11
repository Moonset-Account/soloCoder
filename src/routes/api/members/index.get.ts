import { routeLoader$, routeAction$ } from '@builder.io/qwik-city';
import { getAllMembers, createMember, updateMember } from '~/lib/services/memberService';
import { initializeDatabase } from '~/lib/db';

export const useMembersLoader = routeLoader$(() => {
  initializeDatabase();
  const members = getAllMembers();
  return { members };
});

export const useCreateMemberAction = routeAction$((data) => {
  initializeDatabase();
  
  const result = createMember({
    name: data.name as string,
    phone: data.phone as string,
    license_plate: data.license_plate as string,
    card_type: data.card_type as string,
    total_uses: parseInt(data.total_uses as string),
    expire_date: data.expire_date as string | undefined,
  });
  
  return result;
}, 'createMember');

export const useUpdateMemberAction = routeAction$((data) => {
  initializeDatabase();
  
  const id = parseInt(data.id as string);
  const updateData: any = {};
  
  if (data.name) updateData.name = data.name;
  if (data.phone) updateData.phone = data.phone;
  if (data.card_type) updateData.card_type = data.card_type;
  if (data.total_uses) updateData.total_uses = parseInt(data.total_uses as string);
  if (data.remaining_uses !== undefined) updateData.remaining_uses = parseInt(data.remaining_uses as string);
  if (data.expire_date) updateData.expire_date = data.expire_date;
  
  return updateMember(id, updateData);
}, 'updateMember');

export default function () {
  return null;
}
