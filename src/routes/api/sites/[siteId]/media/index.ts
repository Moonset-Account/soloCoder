import { mockService } from '../../../../../lib/mockService';

export const onGet = async ({ params, url }: { params: { siteId: string }; url: URL }) => {
  try {
    const status = url.searchParams.get('status') as any;
    const entryId = url.searchParams.get('entryId');
    const includeVersions = url.searchParams.get('includeVersions') === 'true';
    
    let media;
    if (status) {
      media = mockService.getMediaByStatus(params.siteId, status);
    } else {
      media = mockService.getMediaList(params.siteId, entryId || undefined, includeVersions);
    }
    
    return Response.json({ data: media, success: true });
  } catch (error) {
    return Response.json({ error: '获取素材列表失败', success: false }, { status: 500 });
  }
};

export const onPost = async ({ params, request }: { params: { siteId: string }; request: Request }) => {
  try {
    const data = await request.json();
    
    if (!data.url || !data.fileName) {
      return Response.json({ error: '缺少必要字段', success: false }, { status: 400 });
    }
    
    const media = mockService.createMedia({
      ...data,
      siteId: params.siteId,
      userId: data.userId || 'user-1',
      type: data.type || 'IMAGE',
      tags: data.tags || [],
    });
    
    return Response.json({ data: media, success: true });
  } catch (error) {
    return Response.json({ error: '创建素材失败', success: false }, { status: 500 });
  }
};
