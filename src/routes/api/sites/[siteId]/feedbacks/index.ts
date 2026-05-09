import { mockService } from '../../../../../lib/mockService';

export const onGet = async ({ params, url }: { params: { siteId: string }; url: URL }) => {
  try {
    const status = url.searchParams.get('status') as any;
    const entryId = url.searchParams.get('entryId');
    
    const feedbacks = mockService.getFeedbacks(params.siteId, entryId || undefined, status);
    return Response.json({ data: feedbacks, success: true });
  } catch (error) {
    return Response.json({ error: '获取反馈列表失败', success: false }, { status: 500 });
  }
};

export const onPost = async ({ params, request }: { params: { siteId: string }; request: Request }) => {
  try {
    const data = await request.json();
    
    if (!data.title || !data.content) {
      return Response.json({ error: '缺少必要字段', success: false }, { status: 400 });
    }
    
    const feedback = mockService.createFeedback({
      ...data,
      siteId: params.siteId,
      userId: data.userId || 'user-1',
      status: 'PENDING',
    });
    
    return Response.json({ data: feedback, success: true });
  } catch (error) {
    return Response.json({ error: '创建反馈失败', success: false }, { status: 500 });
  }
};
