import { component$, useVisibleTask$, useStore } from '@builder.io/qwik';
import { Link, useNavigate } from '@builder.io/qwik-city';
import { createInitialState, loadSites, loadSite, setCurrentUser, clearError } from '../lib/store';
import { formatDate, getStatusText } from '../lib/utils';
import { Loading } from '../components/ui/Loading';
import { Empty } from '../components/ui/Empty';
import { ErrorState } from '../components/ui/Error';
import type { Site } from '../generated/prisma';

interface SiteCardProps {
  site: Site;
  store: ReturnType<typeof createInitialState>;
}

const SiteCard = component$<SiteCardProps>(({ site, store }) => {
  const nav = useNavigate();
  
  const getProgressPercent = () => {
    const stages = store.currentSiteStages.filter(s => s.siteId === site.id);
    if (stages.length === 0) return 0;
    const completed = stages.filter(s => s.status === 'COMPLETED').length;
    return Math.round((completed / stages.length) * 100);
  };
  
  return (
    <div 
      class="card cursor-pointer hover:shadow-md transition-shadow"
      onClick$={() => nav(`/sites/${site.id}/media`)}
    >
      <div class="card-header">
        <div class="flex justify-between items-start">
          <div>
            <h3 class="text-lg font-semibold">{site.name}</h3>
            <p class="text-muted text-sm mt-1">{site.address}</p>
          </div>
          <span class={`badge ${site.isActive ? 'badge-success' : 'badge-secondary'}`}>
            {site.isActive ? '进行中' : '已完成'}
          </span>
        </div>
      </div>
      <div class="card-body">
        <div class="grid grid-cols-2 gap-md mb-md">
          <div>
            <div class="text-muted text-xs mb-xs">业主</div>
            <div class="font-medium">{site.ownerName}</div>
          </div>
          <div>
            <div class="text-muted text-xs mb-xs">开工日期</div>
            <div class="font-medium">{formatDate(site.startDate)}</div>
          </div>
          <div>
            <div class="text-muted text-xs mb-xs">预计完工</div>
            <div class="font-medium">{formatDate(site.expectedEndDate)}</div>
          </div>
          <div>
            <div class="text-muted text-xs mb-xs">联系电话</div>
            <div class="font-medium">{site.ownerPhone || '-'}</div>
          </div>
        </div>
        
        {site.description && (
          <div class="mb-md">
            <div class="text-muted text-xs mb-xs">项目描述</div>
            <div class="text-sm">{site.description}</div>
          </div>
        )}
        
        <div>
          <div class="flex justify-between text-sm mb-xs">
            <span class="text-muted">施工进度</span>
            <span class="font-medium">{getProgressPercent()}%</span>
          </div>
          <div class="w-full bg-gray-200 rounded-full h-2">
            <div 
              class="bg-blue-600 h-2 rounded-full transition-all"
              style={{ width: `${getProgressPercent()}%` }}
            />
          </div>
        </div>
      </div>
      <div class="card-footer">
        <div class="flex gap-sm justify-end">
          <Link href={`/sites/${site.id}/media`} class="btn btn-sm btn-outline">
            素材管理
          </Link>
          <Link href={`/sites/${site.id}/timeline`} class="btn btn-sm btn-primary">
            查看进度
          </Link>
        </div>
      </div>
    </div>
  );
});

export default component$(() => {
  const store = useStore(createInitialState());
  
  useVisibleTask$(async () => {
    await loadSites(store);
    if (store.sites.length > 0) {
      await loadSite(store, store.sites[0].id);
    }
  });
  
  return (
    <div class="min-h-screen bg-gray-50">
      <header class="bg-white border-b sticky top-0 z-50">
        <div class="container py-md flex justify-between items-center">
          <div class="flex items-center gap-md">
            <h1 class="text-xl font-bold text-blue-600">🏗️ 装修进度打卡墙</h1>
            <span class="text-muted text-sm">工地进度拍照打卡系统</span>
          </div>
          <div class="flex items-center gap-sm">
            <div class="mr-md">
              <span class="text-sm text-muted mr-sm">当前用户：</span>
              <span class={`badge ${store.currentUser?.role === 'INTERNAL' ? 'badge-primary' : 'badge-info'}`}>
                {store.currentUser?.name} ({store.currentUser?.role === 'INTERNAL' ? '内部' : '外部'})
              </span>
            </div>
            <button 
              class="btn btn-sm btn-secondary"
              onClick$={() => {
                const users = [
                  { id: 'user-1', role: 'INTERNAL' as const, name: '张经理' },
                  { id: 'user-2', role: 'INTERNAL' as const, name: '李设计师' },
                  { id: 'user-3', role: 'EXTERNAL' as const, name: '王客户' },
                ];
                const currentIndex = users.findIndex(u => u.id === store.currentUser?.id);
                const nextUser = users[(currentIndex + 1) % users.length];
                setCurrentUser(store, nextUser);
              }}
            >
              切换用户
            </button>
          </div>
        </div>
      </header>
      
      <main class="container py-lg">
        <div class="flex justify-between items-center mb-lg">
          <div>
            <h2 class="text-2xl font-bold">我的工地</h2>
            <p class="text-muted mt-sm">管理所有装修项目的进度和素材</p>
          </div>
          <button 
            class="btn btn-primary"
            onClick$={() => alert('创建新工地功能演示（在真实环境中会打开创建表单）')}
          >
            + 新建工地
          </button>
        </div>
        
        {store.isLoading && <Loading text="加载工地列表..." />}
        
        {!store.isLoading && store.error && (
          <ErrorState 
            message={store.error}
            onAction$={async () => {
              clearError(store);
              await loadSites(store);
            }}
          />
        )}
        
        {!store.isLoading && !store.error && store.sites.length === 0 && (
          <Empty 
            icon="🏗️"
            title="暂无工地"
            description="点击上方按钮创建您的第一个装修项目"
            actionText="新建工地"
            onAction$={() => alert('创建新工地功能演示')}
          />
        )}
        
        {!store.isLoading && !store.error && store.sites.length > 0 && (
          <div class="grid grid-cols-2 gap-lg">
            {store.sites.map(site => (
              <SiteCard key={site.id} site={site} store={store} />
            ))}
          </div>
        )}
        
        <div class="mt-xl">
          <div class="card">
            <div class="card-header">
              <h3 class="font-semibold">📋 功能说明</h3>
            </div>
            <div class="card-body">
              <div class="grid grid-cols-2 gap-lg">
                <div>
                  <h4 class="font-medium mb-sm">📸 页面1：素材录入与分栏预览</h4>
                  <p class="text-muted text-sm mb-sm">
                    支持工地照片、视频等素材的批量录入，通过分栏布局同时展示素材列表和详情，
                    支持状态追踪（草稿/提交/通过/拒绝）和版本历史记录。
                  </p>
                  <Link href={store.sites[0] ? `/sites/${store.sites[0].id}/media` : '#'} class="text-sm">
                    进入素材管理 →
                  </Link>
                </div>
                <div>
                  <h4 class="font-medium mb-sm">📅 页面2：进度时间线与交付反馈</h4>
                  <p class="text-muted text-sm mb-sm">
                    以时间线形式展示施工进度，支持阶段划分、进度标记，
                    以及完整的反馈闭环（发起-响应-确认-关闭）。
                  </p>
                  <Link href={store.sites[0] ? `/sites/${store.sites[0].id}/timeline` : '#'} class="text-sm">
                    查看进度时间线 →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      
      <footer class="bg-white border-t mt-auto py-md">
        <div class="container text-center text-muted text-sm">
          <p>装修公司工地进度拍照打卡墙 © 2024</p>
          <p class="mt-xs">技术栈：Qwik City + TypeScript + Prisma + PostgreSQL</p>
        </div>
      </footer>
    </div>
  );
});
