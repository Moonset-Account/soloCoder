import { mockService } from '../../../../../../lib/mockService';

export const onGet = async ({ params }: { params: { siteId: string; entryId: string } }) => {
  try {
    const entry = mockService.getEntry(params.entryId);
    if (!entry) {
      return Response.json({ error: '进度条目不存在', success: false }, { status: 404 });
    }
    
    const media = mockService.getMediaList(params.siteId, params.entryId);
    const feedbacks = mockService.getFeedbacks(params.siteId, params.entryId);
    
    return Response.json({
      data: {
        entry,
        media,
        feedbacks,
      },
      success: true,
    });
  } catch (error) {
    return Response.json({ error: '获取进度条目失败', success: false }, { status: 500 });
  }
};

export const onPut = async ({ params, request }: { params: { entryId: string }; request: Request }) => {
  try {
    const data = await request.json();
    const entry = mockService.updateEntry(params.entryId, data);
    
    if (!entry) {
      return Response.json({ error: '进度条目不存在', success: false }, { status: 404 });
    }
    
    return Response.json({ data: entry, success: true });
  } catch (error) {
    return Response.json({ error: '更新进度条目失败', success: false }, { status: 500 });
  }
};
