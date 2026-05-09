import { component$, useVisibleTask$, useStore, $, useSignal, useComputed$ } from '@builder.io/qwik';
import { Link, routeLoader$ } from '@builder.io/qwik-city';
import { createInitialState, loadSite, loadSiteEntries, loadSiteMedia, loadSiteFeedbacks, loadSiteStages, createEntry, createFeedback, updateFeedback } from '../../../../lib/store';
import { formatDateTime, getStatusBadgeClass, getStatusText } from '../../../../lib/utils';
import { Loading } from '../../../../components/ui/Loading';
import { Empty } from '../../../../components/ui/Empty';
import { ErrorState } from '../../../../components/ui/Error';
import type { ProgressEntry, Feedback, FeedbackStatus, ProgressStage, ProgressStatus } from '../../../../generated/prisma';
import { mockService } from '../../../../lib/mockService';

const FEEDBACK_STATUS_FILTERS: (FeedbackStatus | 'ALL')[] = ['ALL', 'PENDING', 'RESOLVED', 'CLOSED', 'REOPENED'];

export const useSiteId = routeLoader$(({ params }) => {
  return params.siteId;
});

export default component$(() => {
  const siteId = useSiteId();
  const store = useStore(createInitialState());
  const selectedEntryId = useSignal<string | null>(null);
  const showEntryForm = useSignal(false);
  const showFeedbackForm = useSignal(false);
  const showEntryDrawer = useSignal(false);
  const feedbackStatusFilter = useSignal<FeedbackStatus | 'ALL'>('ALL');
  
  const entryTitle = useSignal('');
  const entryDescription = useSignal('');
  const entryStageId = useSignal('');
  const entryLocation = useSignal('');
  const entryNotes = useSignal('');
  
  const feedbackTitle = useSignal('');
  const feedbackContent = useSignal('');
  const feedbackPriority = useSignal<string>('1');
  const feedbackAssigneeId = useSignal('');
  
  const selectedEntry = useComputed$(() => {
    if (!selectedEntryId.value) return null;
    return store.currentSiteEntries.find(e => e.id === selectedEntryId.value) || null;
  });
  
  const selectedEntryMedia = useComputed$(() => {
    if (!selectedEntryId.value) return [];
    return store.currentSiteMedia.filter(m => m.entryId === selectedEntryId.value);
  });
  
  const selectedEntryFeedbacks = useComputed$(() => {
    if (!selectedEntryId.value) return [];
    return store.currentSiteFeedbacks.filter(f => f.entryId === selectedEntryId.value);
  });
  
  const filteredFeedbacks = useComputed$(() => {
    if (feedbackStatusFilter.value === 'ALL') {
      return store.currentSiteFeedbacks;
    }
    return store.currentSiteFeedbacks.filter(f => f.status === feedbackStatusFilter.value);
  });
  
  useVisibleTask$(async () => {
    await loadSite(store, siteId.value);
    await loadSiteEntries(store, siteId.value);
    await loadSiteMedia(store, siteId.value);
    await loadSiteFeedbacks(store, siteId.value);
    await loadSiteStages(store, siteId.value);
  });
  
  const handleSelectEntry = $((entry: ProgressEntry) => {
    selectedEntryId.value = entry.id;
    showEntryDrawer.value = true;
  });
  
  const handleCreateEntry = $(async () => {
    if (!entryTitle.value.trim() || !entryDescription.value.trim()) {
      alert('请输入进度标题和描述');
      return;
    }
    
    await createEntry(store, siteId.value, {
      title: entryTitle.value,
      description: entryDescription.value,
      location: entryLocation.value,
      notes: entryNotes.value,
      stageId: entryStageId.value || undefined,
    });
    
    entryTitle.value = '';
    entryDescription.value = '';
    entryLocation.value = '';
    entryNotes.value = '';
    entryStageId.value = '';
    showEntryForm.value = false;
  });
  
  const handleCreateFeedback = $(async () => {
    if (!feedbackTitle.value.trim() || !feedbackContent.value.trim()) {
      alert('请输入反馈标题和内容');
      return;
    }
    
    await createFeedback(store, siteId.value, {
      title: feedbackTitle.value,
      content: feedbackContent.value,
      priority: parseInt(feedbackPriority.value) || 1,
      assigneeId: feedbackAssigneeId.value || undefined,
      entryId: selectedEntryId.value || undefined,
    });
    
    feedbackTitle.value = '';
    feedbackContent.value = '';
    feedbackPriority.value = '1';
    feedbackAssigneeId.value = '';
    showFeedbackForm.value = false;
  });
  
  const handleRespondFeedback = $(async (feedbackId: string, response: string, newStatus: FeedbackStatus) => {
    await updateFeedback(store, feedbackId, {
      response,
      status: newStatus,
    });
  });
  
  const handleUpdateFeedbackStatus = $(async (feedbackId: string, status: FeedbackStatus) => {
    await updateFeedback(store, feedbackId, { status });
  });
  
  return (
    <div class="min-h-screen bg-gray-50 flex flex-col">
      <header class="bg-white border-b sticky top-0 z-50">
        <div class="container py-md flex justify-between items-center">
          <div class="flex items-center gap-md">
            <Link href="/" class="text-xl font-bold text-blue-600">🏗️</Link>
            <div>
              <h1 class="text-lg font-semibold">{store.currentSite?.name || '加载中...'}</h1>
              <p class="text-muted text-sm">进度时间线 · 交付反馈</p>
            </div>
          </div>
          <div class="flex items-center gap-sm">
            <Link href={`/sites/${siteId.value}/media`} class="btn btn-sm btn-outline">
              📷 素材管理
            </Link>
            {store.currentUser?.role === 'INTERNAL' && (
              <button 
                class="btn btn-sm btn-primary"
                onClick$={() => showEntryForm.value = true}
              >
                + 添加进度
              </button>
            )}
          </div>
        </div>
      </header>
      
      {store.isLoading && <Loading text="加载进度数据..." />}
      
      {store.error && <ErrorState message={store.error} onAction$={() => loadSite(store, siteId.value)} />}
      
      {!store.isLoading && !store.error && (
        <main class="flex-1 flex flex-col lg:flex-row">
          <div class="flex-1 p-md overflow-auto">
            {store.currentSiteStages.length > 0 && (
              <div class="mb-lg">
                <h3 class="font-semibold mb-sm">项目阶段</h3>
                <div class="flex flex-wrap gap-xs">
                  {store.currentSiteStages.map(stage => (
                    <div 
                      key={stage.id}
                      class={`px-sm py-xs rounded-full text-sm ${
                        stage.status === 'COMPLETED' 
                          ? 'bg-green-100 text-green-700' 
                          : stage.status === 'IN_PROGRESS' 
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {stage.orderIndex}. {stage.name}
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            <h3 class="font-semibold mb-sm">进度时间线</h3>
            
            {store.currentSiteEntries.length > 0 ? (
              <div class="relative pl-lg">
                <div 
                  class="absolute left-4 top-0 bottom-0 w-0.5 bg-blue-200"
                />
                <div class="space-y-lg">
                  {store.currentSiteEntries.map(entry => (
                    <div key={entry.id} class="relative pl-8">
                      <div 
                        class="absolute left-0 top-0 w-8 h-8 -ml-4 rounded-full flex items-center justify-center bg-blue-500 text-white text-xs font-medium"
                      >
                        {entry.stageId 
                          ? (store.currentSiteStages.find(s => s.id === entry.stageId)?.orderIndex || '•')
                          : '•'
                        }
                      </div>
                      <div 
                        class="card cursor-pointer hover:shadow-md transition-shadow"
                        onClick$={() => handleSelectEntry(entry)}
                      >
                        <div class="card-body">
                          <div class="flex justify-between items-start mb-sm">
                            <div>
                              <h3 class="font-semibold">{entry.title}</h3>
                              <div class="flex items-center gap-sm mt-xs">
                                <span class="text-muted text-sm">{formatDateTime(entry.entryDate)}</span>
                                {entry.location && (
                                  <>
                                    <span class="text-muted">·</span>
                                    <span class="text-muted text-sm">📍 {entry.location}</span>
                                  </>
                                )}
                              </div>
                            </div>
                            <span class={`badge ${getStatusBadgeClass(entry.status as any)}`}>
                              {getStatusText(entry.status as any)}
                            </span>
                          </div>
                          <p class="text-gray-600 text-sm">{entry.description}</p>
                          <div class="mt-sm flex items-center gap-xs">
                            <span class="text-xs text-muted">
                              📷 {store.currentSiteMedia.filter(m => m.entryId === entry.id).length} 张照片
                            </span>
                            <span class="text-xs text-muted">
                              · 💬 {store.currentSiteFeedbacks.filter(f => f.entryId === entry.id).length} 条反馈
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <Empty 
                icon="📅" 
                title="暂无进度记录" 
                description="点击上方按钮添加第一条进度记录"
              />
            )}
          </div>
          
          <aside class="w-full lg:w-96 border-t lg:border-t-0 lg:border-l bg-white p-md">
            <div class="flex justify-between items-center mb-md">
              <h3 class="font-semibold">交付反馈看板</h3>
              <button 
                class="btn btn-sm btn-primary"
                onClick$={() => showFeedbackForm.value = true}
              >
                + 发起反馈
              </button>
            </div>
            
            <div class="mb-md flex flex-wrap gap-xs">
              {FEEDBACK_STATUS_FILTERS.map(status => (
                <button
                  key={status}
                  class={`px-sm py-xs rounded text-sm ${
                    feedbackStatusFilter.value === status 
                      ? 'bg-blue-500 text-white' 
                      : 'bg-gray-100 hover:bg-gray-200'
                  }`}
                  onClick$={() => feedbackStatusFilter.value = status}
                >
                  {status === 'ALL' ? '全部' : getStatusText(status)}
                </button>
              ))}
            </div>
            
            {filteredFeedbacks.value.length > 0 ? (
              <div class="space-y-md">
                {filteredFeedbacks.value.map(feedback => (
                  <div key={feedback.id} class="card">
                    <div class="card-header">
                      <div class="flex justify-between items-start">
                        <div>
                          <h3 class="font-semibold">{feedback.title}</h3>
                          <div class="flex items-center gap-sm mt-xs">
                            <span class={`badge ${getStatusBadgeClass(feedback.status)}`}>
                              {getStatusText(feedback.status)}
                            </span>
                            <span class="text-muted text-sm">
                              {formatDateTime(feedback.createdAt)}
                            </span>
                            {feedback.priority > 1 && (
                              <span class="badge badge-danger">
                                优先级: {feedback.priority}
                              </span>
                            )}
                          </div>
                        </div>
                        {store.currentUser?.role === 'INTERNAL' && feedback.status === 'PENDING' && (
                          <div class="flex gap-sm">
                            <button
                              class="btn btn-sm btn-outline"
                              onClick$={async () => {
                                const response = prompt('请输入回复内容：');
                                if (response) {
                                  await handleRespondFeedback(feedback.id, response, 'RESOLVED');
                                }
                              }}
                            >
                              回复
                            </button>
                            <button
                              class="btn btn-sm btn-secondary"
                              onClick$={async () => {
                                await handleUpdateFeedbackStatus(feedback.id, 'CLOSED');
                              }}
                            >
                              关闭
                            </button>
                          </div>
                        )}
                        {store.currentUser?.role === 'EXTERNAL' && feedback.status === 'RESOLVED' && (
                          <div class="flex gap-sm">
                            <button
                              class="btn btn-sm btn-primary"
                              onClick$={async () => {
                                await handleUpdateFeedbackStatus(feedback.id, 'CLOSED');
                              }}
                            >
                              确认通过
                            </button>
                            <button
                              class="btn btn-sm btn-outline"
                              onClick$={async () => {
                                await handleUpdateFeedbackStatus(feedback.id, 'REOPENED');
                              }}
                            >
                              需要修改
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                    <div class="card-body">
                      <p class="mb-md">{feedback.content}</p>
                      
                      {feedback.response && (
                        <div class="bg-blue-50 rounded-md p-md">
                          <div class="flex items-center gap-sm mb-xs">
                            <span class="font-medium text-blue-600">回复：</span>
                            <span class="text-muted text-sm">{formatDateTime(feedback.responseDate)}</span>
                          </div>
                          <p class="text-sm">{feedback.response}</p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <Empty 
                icon="💬" 
                title="暂无反馈" 
                description="当前筛选条件下没有反馈记录"
              />
            )}
          </aside>
        </main>
      )}
      
      {showEntryForm.value && (
        <div 
          class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-lg"
          onClick$={() => showEntryForm.value = false}
        >
          <div 
            class="bg-white rounded-lg shadow-xl w-full max-w-lg"
            onClick$={(e) => e.stopPropagation()}
          >
            <div class="p-md border-b">
              <h3 class="font-semibold text-lg">添加进度记录</h3>
            </div>
            <div class="p-md">
              <div class="form-group">
                <label class="form-label">标题 *</label>
                <input 
                  type="text" 
                  class="input"
                  placeholder="例如：水电改造完成"
                  bind:value={entryTitle}
                />
              </div>
              <div class="form-group">
                <label class="form-label">描述 *</label>
                <textarea 
                  class="textarea"
                  placeholder="详细描述这次进度的情况..."
                  bind:value={entryDescription}
                />
              </div>
              <div class="grid grid-cols-2 gap-md">
                <div class="form-group">
                  <label class="form-label">阶段</label>
                  <select 
                    class="select"
                    bind:value={entryStageId}
                  >
                    <option value="">选择阶段</option>
                    {store.currentSiteStages.map(stage => (
                      <option key={stage.id} value={stage.id}>
                        {stage.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">位置</label>
                  <input 
                    type="text" 
                    class="input"
                    placeholder="例如：主卧、客厅"
                    bind:value={entryLocation}
                  />
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">备注</label>
                <textarea 
                  class="textarea"
                  placeholder="内部备注信息..."
                  bind:value={entryNotes}
                />
              </div>
            </div>
            <div class="p-md border-t flex gap-sm justify-end">
              <button 
                class="btn btn-outline"
                onClick$={() => showEntryForm.value = false}
              >
                取消
              </button>
              <button 
                class="btn btn-primary"
                onClick$={handleCreateEntry}
              >
                保存
              </button>
            </div>
          </div>
        </div>
      )}
      
      {showFeedbackForm.value && (
        <div 
          class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-lg"
          onClick$={() => showFeedbackForm.value = false}
        >
          <div 
            class="bg-white rounded-lg shadow-xl w-full max-w-lg"
            onClick$={(e) => e.stopPropagation()}
          >
            <div class="p-md border-b">
              <h3 class="font-semibold text-lg">发起交付反馈</h3>
            </div>
            <div class="p-md">
              <div class="form-group">
                <label class="form-label">标题 *</label>
                <input 
                  type="text" 
                  class="input"
                  placeholder="例如：水电改造验收确认"
                  bind:value={feedbackTitle}
                />
              </div>
              <div class="form-group">
                <label class="form-label">内容 *</label>
                <textarea 
                  class="textarea"
                  placeholder="详细描述需要反馈的内容..."
                  bind:value={feedbackContent}
                />
              </div>
              <div class="grid grid-cols-2 gap-md">
                <div class="form-group">
                  <label class="form-label">优先级</label>
                  <select 
                    class="select"
                    bind:value={feedbackPriority}
                  >
                    <option value={1}>普通</option>
                    <option value={2}>重要</option>
                    <option value={3}>紧急</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">指派人</label>
                  <select 
                    class="select"
                    bind:value={feedbackAssigneeId}
                  >
                    <option value="">选择指派人</option>
                    {mockService.getUsers().map(user => (
                      <option key={user.id} value={user.id}>
                        {user.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <div class="p-md border-t flex gap-sm justify-end">
              <button 
                class="btn btn-outline"
                onClick$={() => showFeedbackForm.value = false}
              >
                取消
              </button>
              <button 
                class="btn btn-primary"
                onClick$={handleCreateFeedback}
              >
                发送
              </button>
            </div>
          </div>
        </div>
      )}
      
      {showEntryDrawer.value && selectedEntry.value && (
        <div 
          class="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-end"
          onClick$={() => showEntryDrawer.value = false}
        >
          <div 
            class="w-full max-w-2xl bg-white h-full overflow-y-auto shadow-xl"
            onClick$={(e) => e.stopPropagation()}
          >
            <div class="p-md border-b flex justify-between items-center sticky top-0 bg-white z-10">
              <div>
                <h3 class="font-semibold text-lg">{selectedEntry.value.title}</h3>
                <p class="text-muted text-sm mt-xs">{formatDateTime(selectedEntry.value.entryDate)}</p>
              </div>
              <button 
                class="btn btn-sm btn-outline"
                onClick$={() => showEntryDrawer.value = false}
              >
                关闭
              </button>
            </div>
            <div class="p-md">
              <div class="mb-lg">
                <h4 class="font-semibold mb-sm">描述</h4>
                <p class="text-gray-700">{selectedEntry.value.description}</p>
              </div>
              
              {selectedEntry.value.notes && (
                <div class="mb-lg">
                  <h4 class="font-semibold mb-sm">备注</h4>
                  <p class="text-muted">{selectedEntry.value.notes}</p>
                </div>
              )}
              
              <div class="mb-lg">
                <div class="flex justify-between items-center mb-sm">
                  <h4 class="font-semibold">相关照片</h4>
                  <button 
                    class="btn btn-sm btn-outline"
                    onClick$={() => {
                      showFeedbackForm.value = true;
                    }}
                  >
                    + 发起反馈
                  </button>
                </div>
                
                {selectedEntryMedia.value.length > 0 ? (
                  <div class="grid grid-cols-3 gap-sm">
                    {selectedEntryMedia.value.map(media => (
                      <div key={media.id} class="aspect-square bg-gray-100 rounded-md overflow-hidden">
                        <img 
                          src={media.url} 
                          alt={media.title || ''}
                          class="w-full h-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <p class="text-muted text-sm">暂无相关照片</p>
                )}
              </div>
              
              <div>
                <h4 class="font-semibold mb-sm">相关反馈</h4>
                
                {selectedEntryFeedbacks.value.length > 0 ? (
                  <div class="space-y-sm">
                    {selectedEntryFeedbacks.value.map(feedback => (
                      <div key={feedback.id} class="card">
                        <div class="card-body">
                          <div class="flex justify-between items-start mb-sm">
                            <div class="flex items-center gap-sm">
                              <span class={`badge ${getStatusBadgeClass(feedback.status)}`}>
                                {getStatusText(feedback.status)}
                              </span>
                              <span class="font-medium">{feedback.title}</span>
                            </div>
                            <span class="text-muted text-sm">
                              {formatDateTime(feedback.createdAt)}
                            </span>
                          </div>
                          <p class="text-sm text-gray-600">{feedback.content}</p>
                          {feedback.response && (
                            <div class="mt-sm pt-sm border-t">
                              <div class="flex items-center gap-sm mb-xs">
                                <span class="font-medium text-blue-600 text-sm">回复：</span>
                                <span class="text-muted text-xs">
                                  {formatDateTime(feedback.responseDate)}
                                </span>
                              </div>
                              <p class="text-sm text-gray-700">{feedback.response}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p class="text-muted text-sm">暂无相关反馈</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
