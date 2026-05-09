import { mockService } from '../../../../../../lib/mockService';

export const onGet = async ({ params }: { params: { siteId: string; mediaId: string } }) => {
  try {
    const media = mockService.getMedia(params.mediaId);
    if (!media) {
      return Response.json({ error: '素材不存在', success: false }, { status: 404 });
    }
    
    const versions = mockService.getMediaVersions(params.mediaId);
    
    return Response.json({
      data: {
        media,
        versions,
      },
      success: true,
    });
  } catch (error) {
    return Response.json({ error: '获取素材失败', success: false }, { status: 500 });
  }
};

export const onPut = async ({ params, request }: { params: { mediaId: string }; request: Request }) => {
  try {
    const data = await request.json();
    const media = mockService.updateMedia(params.mediaId, data);
    
    if (!media) {
      return Response.json({ error: '素材不存在', success: false }, { status: 404 });
    }
    
    return Response.json({ data: media, success: true });
  } catch (error) {
    return Response.json({ error: '更新素材失败', success: false }, { status: 500 });
  }
};
