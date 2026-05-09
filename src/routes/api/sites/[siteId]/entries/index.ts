import { mockService } from '../../../../../lib/mockService';

export const onGet = async ({ params }: { params: { siteId: string } }) => {
  try {
    const entries = mockService.getEntries(params.siteId);
    return Response.json({ data: entries, success: true });
  } catch (error) {
    return Response.json({ error: '获取进度列表失败', success: false }, { status: 500 });
  }
};

export const onPost = async ({ params, request }: { params: { siteId: string }; request: Request }) => {
  try {
    const data = await request.json();
    
    if (!data.title || !data.description) {
      return Response.json({ error: '缺少必要字段', success: false }, { status: 400 });
    }
    
    const entry = mockService.createEntry({
      ...data,
      siteId: params.siteId,
      userId: data.userId || 'user-1',
      entryDate: data.entryDate ? new Date(data.entryDate) : new Date(),
    });
    
    return Response.json({ data: entry, success: true });
  } catch (error) {
    return Response.json({ error: '创建进度条目失败', success: false }, { status: 500 });
  }
};
