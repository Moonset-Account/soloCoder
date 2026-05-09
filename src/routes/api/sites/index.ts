import { mockService } from '../../../lib/mockService';

export const onGet = async () => {
  try {
    const sites = mockService.getSites();
    return Response.json({ data: sites, success: true });
  } catch (error) {
    return Response.json({ error: '获取工地列表失败', success: false }, { status: 500 });
  }
};

export const onPost = async ({ request }: { request: Request }) => {
  try {
    const data = await request.json();
    
    if (!data.name || !data.address || !data.ownerName) {
      return Response.json({ error: '缺少必要字段', success: false }, { status: 400 });
    }
    
    const site = mockService.createSite({
      ...data,
      userId: data.userId || 'user-1',
    });
    
    return Response.json({ data: site, success: true });
  } catch (error) {
    return Response.json({ error: '创建工地失败', success: false }, { status: 500 });
  }
};
