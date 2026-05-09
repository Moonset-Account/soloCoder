import { mockService } from '../../../../../../lib/mockService';

export const onGet = async ({ params }: { params: { siteId: string; feedbackId: string } }) => {
  try {
    const feedback = mockService.getFeedback(params.feedbackId);
    if (!feedback) {
      return Response.json({ error: '反馈不存在', success: false }, { status: 404 });
    }
    
    return Response.json({ data: feedback, success: true });
  } catch (error) {
    return Response.json({ error: '获取反馈失败', success: false }, { status: 500 });
  }
};

export const onPut = async ({ params, request }: { params: { feedbackId: string }; request: Request }) => {
  try {
    const data = await request.json();
    const feedback = mockService.updateFeedback(params.feedbackId, data);
    
    if (!feedback) {
      return Response.json({ error: '反馈不存在', success: false }, { status: 404 });
    }
    
    return Response.json({ data: feedback, success: true });
  } catch (error) {
    return Response.json({ error: '更新反馈失败', success: false }, { status: 500 });
  }
};
