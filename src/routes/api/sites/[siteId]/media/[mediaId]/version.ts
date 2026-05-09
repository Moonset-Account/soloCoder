import { mockService } from '../../../../../../lib/mockService';

export const onPost = async ({ params, request }: { params: { siteId: string; mediaId: string }; request: Request }) => {
  try {
    const data = await request.json();
    
    const version = mockService.createMediaVersion(params.mediaId, {
      ...data,
      siteId: params.siteId,
      userId: data.userId || 'user-1',
    });
    
    if (!version) {
      return Response.json({ error: '创建版本失败', success: false }, { status: 404 });
    }
    
    return Response.json({ data: version, success: true });
  } catch (error) {
    return Response.json({ error: '创建素材版本失败', success: false }, { status: 500 });
  }
};
