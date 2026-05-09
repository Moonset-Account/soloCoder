import { mockService } from '../../../../lib/mockService';

export const onGet = async ({ params }: { params: { siteId: string } }) => {
  try {
    const site = mockService.getSite(params.siteId);
    if (!site) {
      return Response.json({ error: '工地不存在', success: false }, { status: 404 });
    }
    
    const stages = mockService.getStages(params.siteId);
    const entries = mockService.getEntries(params.siteId);
    const media = mockService.getMediaList(params.siteId);
    const feedbacks = mockService.getFeedbacks(params.siteId);
    
    return Response.json({
      data: {
        site,
        stages,
        entries,
        media,
        feedbacks,
      },
      success: true,
    });
  } catch (error) {
    return Response.json({ error: '获取工地详情失败', success: false }, { status: 500 });
  }
};

export const onPut = async ({ params, request }: { params: { siteId: string }; request: Request }) => {
  try {
    const data = await request.json();
    const site = mockService.updateSite(params.siteId, data);
    
    if (!site) {
      return Response.json({ error: '工地不存在', success: false }, { status: 404 });
    }
    
    return Response.json({ data: site, success: true });
  } catch (error) {
    return Response.json({ error: '更新工地失败', success: false }, { status: 500 });
  }
};
