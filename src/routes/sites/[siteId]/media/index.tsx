import { component$, useVisibleTask$, useStore, $, useSignal, useComputed$ } from '@builder.io/qwik';
import { Link, routeLoader$ } from '@builder.io/qwik-city';
import { createInitialState, loadSite, loadSiteMedia, createMedia, updateMediaStatus, createMediaVersion, getMediaVersions } from '../../../../lib/store';
import { formatDateTime, formatFileSize, getStatusBadgeClass, getStatusText } from '../../../../lib/utils';
import { Loading } from '../../../../components/ui/Loading';
import { Empty } from '../../../../components/ui/Empty';
import { ErrorState } from '../../../../components/ui/Error';
import type { MediaItem, MediaStatus } from '../../../../generated/prisma';

interface MediaFormData {
  title: string;
  description: string;
  tags: string;
  location: string;
  notes: string;
  status: MediaStatus;
}

const SAMPLE_IMAGES = [
  'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=construction%20site%20decoration%20interior%20professional%20photography&image_size=square',
  'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=renovation%20kitchen%20installation%20professional%20photography&image_size=square',
  'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=construction%20worker%20painting%20wall%20professional%20photography&image_size=square',
  'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=flooring%20installation%20renovation%20professional%20photography&image_size=square',
];

const STATUS_FILTERS: (MediaStatus | 'ALL')[] = ['ALL', 'DRAFT', 'PENDING_REVIEW', 'APPROVED', 'REJECTED'];

export const useSiteId = routeLoader$(({ params }) => {
  return params.siteId;
});

export default component$(() => {
  const siteId = useSiteId();
  const store = useStore(createInitialState());
  const selectedMediaId = useSignal<string | null>(null);
  const statusFilter = useSignal<MediaStatus | 'ALL'>('ALL');
  const showUploadForm = useSignal(false);
  const showVersionsDrawer = useSignal(false);
  
  const formTitle = useSignal('');
  const formDescription = useSignal('');
  const formTags = useSignal('');
  const formLocation = useSignal('');
  const formNotes = useSignal('');
  const formStatus = useSignal<MediaStatus>('DRAFT');
  const selectedImageUrl = useSignal('');
  
  const filteredMedia = useComputed$(() => {
    if (statusFilter.value === 'ALL') {
      return store.currentSiteMedia;
    }
    return store.currentSiteMedia.filter(m => m.status === statusFilter.value);
  });
  
  const selectedMedia = useComputed$(() => {
    if (!selectedMediaId.value) return null;
    return store.currentSiteMedia.find(m => m.id === selectedMediaId.value) || null;
  });
  
  const mediaVersions = useComputed$(() => {
    if (!selectedMediaId.value) return [];
    return getMediaVersions(store, selectedMediaId.value);
  });
  
  useVisibleTask$(async () => {
    await loadSite(store, siteId.value);
    await loadSiteMedia(store, siteId.value);
  });
  
  const handleSelectMedia = $((media: MediaItem) => {
    selectedMediaId.value = media.id;
  });
  
  const handleUpdateStatus = $(async (mediaId: string, status: MediaStatus) => {
    await updateMediaStatus(store, mediaId, status);
  });
  
  const handleSubmit = $(async () => {
    if (!formTitle.value.trim()) {
      alert('请输入素材标题');
      return;
    }
    
    const url = selectedImageUrl.value || SAMPLE_IMAGES[Math.floor(Math.random() * SAMPLE_IMAGES.length)];
    
    await createMedia(store, siteId.value, {
      title: formTitle.value,
      description: formDescription.value,
      tags: formTags.value.split(',').map(t => t.trim()).filter(Boolean),
      location: formLocation.value,
      notes: formNotes.value,
      url,
      status: formStatus.value,
    });
    
    formTitle.value = '';
    formDescription.value = '';
    formTags.value = '';
    formLocation.value = '';
    formNotes.value = '';
    formStatus.value = 'DRAFT';
    selectedImageUrl.value = '';
    showUploadForm.value = false;
  });
  
  const handleCreateVersion = $(async () => {
    if (!selectedMediaId.value) return;
    
    const changeLog = prompt('请输入版本变更说明：');
    if (!changeLog) return;
    
    const newUrl = SAMPLE_IMAGES[Math.floor(Math.random() * SAMPLE_IMAGES.length)];
    await createMediaVersion(store, selectedMediaId.value!, {
      url: newUrl,
      changeLog,
    });
    
    showVersionsDrawer.value = true;
  });
  
  return (
    <div class="min-h-screen bg-gray-50 flex flex-col">
      <header class="bg-white border-b sticky top-0 z-50">
        <div class="container py-md flex justify-between items-center">
          <div class="flex items-center gap-md">
            <Link href="/" class="text-xl font-bold text-blue-600">🏗️</Link>
            <div>
              <h1 class="text-lg font-semibold">{store.currentSite?.name || '加载中...'}</h1>
              <p class="text-muted text-sm">素材管理 · 分栏预览</p>
            </div>
          </div>
          <div class="flex items-center gap-sm">
            <Link href={`/sites/${siteId.value}/timeline`} class="btn btn-sm btn-outline">
              📅 进度时间线
            </Link>
            {store.currentUser?.role === 'INTERNAL' && (
              <button 
                class="btn btn-sm btn-primary"
                onClick$={() => showUploadForm.value = true}
              >
                + 上传素材
              </button>
            )}
          </div>
        </div>
      </header>
      
      {store.isLoading && <Loading text="加载素材数据..." />}
      
      {store.error && <ErrorState message={store.error} onAction$={() => loadSite(store, siteId.value)} />}
      
      {!store.isLoading && !store.error && (
        <main class="flex-1 flex">
          <aside class="w-64 border-r bg-white p-md hidden md:block">
            <div class="mb-lg">
              <h3 class="font-semibold mb-sm text-sm">状态筛选</h3>
              <div class="space-y-xs">
                {STATUS_FILTERS.map(status => (
                  <button
                    key={status}
                    class={`w-full text-left px-sm py-xs rounded text-sm ${
                      statusFilter.value === status 
                        ? 'bg-blue-50 text-blue-700' 
                        : 'hover:bg-gray-50'
                    }`}
                    onClick$={() => statusFilter.value = status}
                  >
                    {status === 'ALL' ? '全部' : getStatusText(status)}
                    <span class="float-right text-muted">
                      {status === 'ALL' 
                        ? store.currentSiteMedia.length 
                        : store.currentSiteMedia.filter(m => m.status === status).length}
                    </span>
                  </button>
                ))}
              </div>
            </div>
            
            <div>
              <h3 class="font-semibold mb-sm text-sm">快速统计</h3>
              <div class="space-y-sm">
                <div class="flex justify-between text-sm">
                  <span class="text-muted">总素材数</span>
                  <span class="font-medium">{store.currentSiteMedia.length}</span>
                </div>
                <div class="flex justify-between text-sm">
                  <span class="text-muted">已通过</span>
                  <span class="font-medium text-green-600">
                    {store.currentSiteMedia.filter(m => m.status === 'APPROVED').length}
                  </span>
                </div>
                <div class="flex justify-between text-sm">
                  <span class="text-muted">待审核</span>
                  <span class="font-medium text-yellow-600">
                    {store.currentSiteMedia.filter(m => m.status === 'PENDING_REVIEW').length}
                  </span>
                </div>
              </div>
            </div>
          </aside>
          
          <div class="flex-1 p-md overflow-auto">
            <div class="md:hidden mb-md">
              <select 
                class="select"
                value={statusFilter.value}
                onChange$={(e) => statusFilter.value = (e.target as HTMLSelectElement).value as MediaStatus | 'ALL'}
              >
                {STATUS_FILTERS.map(status => (
                  <option key={status} value={status}>
                    {status === 'ALL' ? '全部' : getStatusText(status)}
                  </option>
                ))}
              </select>
            </div>
            
            {filteredMedia.value.length > 0 ? (
              <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-md">
                {filteredMedia.value.map(media => (
                  <div 
                    key={media.id}
                    class={`card cursor-pointer hover:shadow-md transition-shadow ${
                      selectedMediaId.value === media.id ? 'ring-2 ring-blue-500' : ''
                    }`}
                    onClick$={() => handleSelectMedia(media)}
                  >
                    <div class="aspect-square bg-gray-100 overflow-hidden rounded-t-lg">
                      <img 
                        src={media.url} 
                        alt={media.title}
                        class="w-full h-full object-cover"
                      />
                    </div>
                    <div class="p-sm">
                      <div class="flex justify-between items-start mb-xs">
                        <h3 class="font-medium text-sm truncate">{media.title}</h3>
                        <span class={`badge ${getStatusBadgeClass(media.status)}`}>
                          {getStatusText(media.status)}
                        </span>
                      </div>
                      <div class="text-xs text-muted flex items-center gap-xs">
                        <span>v{media.version}</span>
                        <span>·</span>
                        <span>{formatDateTime(media.capturedAt)}</span>
                      </div>
                      {media.tags.length > 0 && (
                        <div class="mt-xs flex flex-wrap gap-xs">
                          {media.tags.slice(0, 2).map((tag: string, idx: number) => (
                            <span key={idx} class="text-xs bg-gray-100 px-xs py-0.5 rounded">
                              {tag}
                            </span>
                          ))}
                          {media.tags.length > 2 && (
                            <span class="text-xs text-muted">+{media.tags.length - 2}</span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <Empty 
                icon="📷" 
                title="暂无素材" 
                description="当前筛选条件下没有找到素材"
              />
            )}
          </div>
          
          {selectedMedia.value && (
            <aside class="w-96 border-l bg-white p-md overflow-auto hidden lg:block">
              <div class="flex justify-between items-start mb-md">
                <h3 class="font-semibold text-lg">{selectedMedia.value.title}</h3>
                <button 
                  class="btn btn-sm btn-outline"
                  onClick$={() => selectedMediaId.value = null}
                >
                  ✕
                </button>
              </div>
              
              <div class="mb-md">
                <img 
                  src={selectedMedia.value.url} 
                  alt={selectedMedia.value.title}
                  class="w-full rounded-lg"
                />
              </div>
              
              <div class="space-y-md">
                <div>
                  <label class="text-sm text-muted">状态</label>
                  <div class="flex items-center gap-sm mt-xs">
                    <span class={`badge ${getStatusBadgeClass(selectedMedia.value.status)}`}>
                      {getStatusText(selectedMedia.value.status)}
                    </span>
                    {store.currentUser?.role === 'INTERNAL' && selectedMedia.value.status !== 'APPROVED' && (
                      <select 
                        class="text-sm border rounded px-sm py-xs"
                        value={selectedMedia.value.status}
                        onChange$={async (e) => {
                          await handleUpdateStatus(
                            selectedMedia.value!.id, 
                            (e.target as HTMLSelectElement).value as MediaStatus
                          );
                        }}
                      >
                        <option value="DRAFT">草稿</option>
                        <option value="PENDING_REVIEW">待审核</option>
                        <option value="APPROVED">已通过</option>
                        <option value="REJECTED">已拒绝</option>
                      </select>
                    )}
                  </div>
                </div>
                
                {selectedMedia.value.description && (
                  <div>
                    <label class="text-sm text-muted">描述</label>
                    <p class="mt-xs">{selectedMedia.value.description}</p>
                  </div>
                )}
                
                <div class="grid grid-cols-2 gap-sm">
                  <div>
                    <label class="text-sm text-muted">版本</label>
                    <p class="mt-xs font-medium">v{selectedMedia.value.version}</p>
                  </div>
                  <div>
                    <label class="text-sm text-muted">拍摄时间</label>
                    <p class="mt-xs font-medium text-sm">{formatDateTime(selectedMedia.value.capturedAt)}</p>
                  </div>
                </div>
                
                {selectedMedia.value.location && (
                  <div>
                    <label class="text-sm text-muted">📍 位置</label>
                    <p class="mt-xs">{selectedMedia.value.location}</p>
                  </div>
                )}
                
                {selectedMedia.value.tags.length > 0 && (
                  <div>
                    <label class="text-sm text-muted">标签</label>
                    <div class="mt-xs flex flex-wrap gap-xs">
                      {selectedMedia.value.tags.map((tag: string, idx: number) => (
                        <span key={idx} class="badge badge-secondary">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                
                {store.currentUser?.role === 'INTERNAL' && (
                  <div class="pt-md border-t space-y-sm">
                    <button 
                      class="w-full btn btn-primary"
                      onClick$={() => showVersionsDrawer.value = true}
                    >
                      📋 版本历史 ({mediaVersions.value.length})
                    </button>
                    <button 
                      class="w-full btn btn-outline"
                      onClick$={handleCreateVersion}
                    >
                      + 创建新版本
                    </button>
                  </div>
                )}
              </div>
            </aside>
          )}
        </main>
      )}
      
      {showUploadForm.value && (
        <div 
          class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-lg"
          onClick$={() => showUploadForm.value = false}
        >
          <div 
            class="bg-white rounded-lg shadow-xl w-full max-w-lg"
            onClick$={(e) => e.stopPropagation()}
          >
            <div class="p-md border-b">
              <h3 class="font-semibold text-lg">上传素材</h3>
            </div>
            <div class="p-md">
              <div class="form-group">
                <label class="form-label">标题 *</label>
                <input 
                  type="text" 
                  class="input"
                  placeholder="例如：水电改造完成照片"
                  bind:value={formTitle}
                />
              </div>
              <div class="form-group">
                <label class="form-label">描述</label>
                <textarea 
                  class="textarea"
                  placeholder="详细描述这个素材的内容..."
                  bind:value={formDescription}
                />
              </div>
              <div class="grid grid-cols-2 gap-md">
                <div class="form-group">
                  <label class="form-label">标签</label>
                  <input 
                    type="text" 
                    class="input"
                    placeholder="用逗号分隔"
                    bind:value={formTags}
                  />
                </div>
                <div class="form-group">
                  <label class="form-label">位置</label>
                  <input 
                    type="text" 
                    class="input"
                    placeholder="例如：主卧、客厅"
                    bind:value={formLocation}
                  />
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">备注</label>
                <textarea 
                  class="textarea"
                  placeholder="内部备注信息..."
                  bind:value={formNotes}
                />
              </div>
              <div class="form-group">
                <label class="form-label">状态</label>
                <select 
                  class="select"
                  bind:value={formStatus}
                >
                  <option value="DRAFT">草稿</option>
                  <option value="PENDING_REVIEW">待审核</option>
                  <option value="APPROVED">已通过</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">选择示例图片</label>
                <div class="grid grid-cols-4 gap-xs">
                  {SAMPLE_IMAGES.map((url, idx) => (
                    <div 
                      key={idx}
                      class={`aspect-square rounded overflow-hidden cursor-pointer ${
                        selectedImageUrl.value === url ? 'ring-2 ring-blue-500' : ''
                      }`}
                      onClick$={() => selectedImageUrl.value = url}
                    >
                      <img src={url} alt={`示例${idx + 1}`} class="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div class="p-md border-t flex gap-sm justify-end">
              <button 
                class="btn btn-outline"
                onClick$={() => showUploadForm.value = false}
              >
                取消
              </button>
              <button 
                class="btn btn-primary"
                onClick$={handleSubmit}
              >
                上传
              </button>
            </div>
          </div>
        </div>
      )}
      
      {showVersionsDrawer.value && selectedMediaId.value && (
        <div 
          class="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-end"
          onClick$={() => showVersionsDrawer.value = false}
        >
          <div 
            class="w-full max-w-md bg-white h-full overflow-y-auto shadow-xl"
            onClick$={(e) => e.stopPropagation()}
          >
            <div class="p-md border-b flex justify-between items-center sticky top-0 bg-white z-10">
              <h3 class="font-semibold text-lg">版本历史</h3>
              <button 
                class="btn btn-sm btn-outline"
                onClick$={() => showVersionsDrawer.value = false}
              >
                关闭
              </button>
            </div>
            <div class="p-md">
              {mediaVersions.value.length > 0 ? (
                <div class="space-y-md">
                  {mediaVersions.value.map((version, idx) => (
                    <div key={version.id} class="card">
                      <div class="card-header">
                        <div class="flex justify-between items-center">
                          <span class="font-semibold">v{version.version}</span>
                          <span class="text-muted text-sm">{formatDateTime(version.createdAt)}</span>
                        </div>
                      </div>
                      <div class="card-body">
                        <img 
                          src={version.url} 
                          alt={`版本${version.version}`}
                          class="w-full rounded-lg mb-sm"
                        />
                        <p class="text-sm text-gray-600">{version.changeLog}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <Empty 
                  icon="📋" 
                  title="暂无版本记录" 
                  description={'点击"创建新版本"来添加版本历史'}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
