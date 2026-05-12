import { component$, useStyles$ } from "@builder.io/qwik";
import { routeLoader$ } from "@builder.io/qwik-city";
import { getDB, insertSampleData, type TermEntry, type TermVersion } from "~/server/db";

export const useStatsLoader = routeLoader$(async () => {
  try {
    insertSampleData();
    const db = getDB();

    const entryCount = db.prepare('SELECT COUNT(*) as count FROM term_entries').get() as { count: number };
    const versionCount = db.prepare('SELECT COUNT(*) as count FROM term_versions').get() as { count: number };
    const enabledCount = db.prepare('SELECT COUNT(*) as count FROM term_versions WHERE is_enabled = 1').get() as { count: number };
    const reviewCount = db.prepare('SELECT COUNT(*) as count FROM review_records').get() as { count: number };

    const recentVersions = db.prepare(`
      SELECT v.*, e.term_zh 
      FROM term_versions v 
      JOIN term_entries e ON v.entry_id = e.id 
      ORDER BY v.created_at DESC 
      LIMIT 5
    `).all() as (TermVersion & { term_zh: string })[];

    const domains = db.prepare(`
      SELECT domain, COUNT(*) as count 
      FROM term_entries 
      GROUP BY domain
    `).all() as { domain: string; count: number }[];

    return {
      stats: {
        entries: entryCount.count,
        versions: versionCount.count,
        enabled: enabledCount.count,
        reviews: reviewCount.count,
      },
      recentVersions,
      domains,
    };
  } catch (error) {
    console.error('Database error:', error);
    return {
      stats: { entries: 0, versions: 0, enabled: 0, reviews: 0 },
      recentVersions: [],
      domains: [],
    };
  }
});

export default component$(() => {
  useStyles$(`
    .dashboard-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 1.25rem;
      margin-bottom: 2rem;
    }

    .stat-card {
      background: white;
      padding: 1.5rem;
      border-radius: 12px;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
      border-left: 4px solid var(--primary);
    }

    .stat-card:nth-child(2) {
      border-left-color: var(--success);
    }

    .stat-card:nth-child(3) {
      border-left-color: var(--warning);
    }

    .stat-card:nth-child(4) {
      border-left-color: var(--info);
    }

    .stat-value {
      font-size: 2.5rem;
      font-weight: 700;
      color: var(--gray-800);
      line-height: 1;
    }

    .stat-label {
      color: var(--gray-500);
      font-size: 0.875rem;
      margin-top: 0.5rem;
    }

    .content-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1.5rem;
    }

    .panel {
      background: white;
      border-radius: 12px;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
      overflow: hidden;
    }

    .panel-header {
      padding: 1rem 1.25rem;
      background: var(--gray-50);
      border-bottom: 1px solid var(--gray-200);
      font-weight: 600;
      color: var(--gray-700);
    }

    .panel-body {
      padding: 1rem;
    }

    .version-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.75rem 1rem;
      border-radius: 8px;
      margin-bottom: 0.5rem;
      transition: background 0.2s;
    }

    .version-item:hover {
      background: var(--gray-50);
    }

    .version-info h4 {
      font-size: 0.9375rem;
      color: var(--gray-800);
      margin-bottom: 0.25rem;
    }

    .version-info p {
      font-size: 0.75rem;
      color: var(--gray-500);
    }

    .version-badge {
      padding: 0.25rem 0.625rem;
      border-radius: 20px;
      font-size: 0.75rem;
      font-weight: 500;
    }

    .badge-enabled {
      background: #dcfce7;
      color: #166534;
    }

    .badge-draft {
      background: #f3f4f6;
      color: #4b5563;
    }

    .domain-item {
      display: flex;
      justify-content: space-between;
      padding: 0.625rem 1rem;
      border-bottom: 1px solid var(--gray-100);
    }

    .domain-item:last-child {
      border-bottom: none;
    }

    .section-title {
      font-size: 1.125rem;
      font-weight: 600;
      color: var(--gray-800);
      margin-bottom: 1rem;
    }

    .welcome-banner {
      background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
      color: white;
      padding: 2rem;
      border-radius: 12px;
      margin-bottom: 2rem;
    }

    .welcome-banner h2 {
      font-size: 1.5rem;
      margin-bottom: 0.5rem;
    }

    .welcome-banner p {
      opacity: 0.9;
      font-size: 0.9375rem;
    }

    .quick-actions {
      display: flex;
      gap: 0.75rem;
      margin-top: 1.25rem;
    }

    .btn {
      padding: 0.625rem 1.25rem;
      border-radius: 8px;
      font-weight: 500;
      font-size: 0.875rem;
      cursor: pointer;
      transition: all 0.2s;
      border: none;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
    }

    .btn-primary {
      background: white;
      color: var(--primary);
    }

    .btn-primary:hover {
      background: #f8fafc;
    }

    .btn-secondary {
      background: rgba(255, 255, 255, 0.2);
      color: white;
    }

    .btn-secondary:hover {
      background: rgba(255, 255, 255, 0.3);
    }

    @media (max-width: 768px) {
      .content-grid {
        grid-template-columns: 1fr;
      }

      .dashboard-grid {
        grid-template-columns: repeat(2, 1fr);
      }

      .quick-actions {
        flex-direction: column;
      }
    }
  `);

  const data = useStatsLoader();

  return (
    <div>
      <div class="welcome-banner">
        <h2>欢迎使用术语库管理系统</h2>
        <p>专业的多语种术语版本管理与质检平台，为您的翻译工作提供可靠支持</p>
        <div class="quick-actions">
          <a href="/version" class="btn btn-primary">
            <span>➕</span> 录入新版本
          </a>
          <a href="/review" class="btn btn-secondary">
            <span>🔍</span> 开始质检
          </a>
        </div>
      </div>

      <div class="dashboard-grid">
        <div class="stat-card">
          <div class="stat-value">{data.value.stats.entries}</div>
          <div class="stat-label">术语条目</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">{data.value.stats.versions}</div>
          <div class="stat-label">版本总数</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">{data.value.stats.enabled}</div>
          <div class="stat-label">已启用版本</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">{data.value.stats.reviews}</div>
          <div class="stat-label">审校记录</div>
        </div>
      </div>

      <div class="content-grid">
        <div class="panel">
          <div class="panel-header">最近版本更新</div>
          <div class="panel-body">
            {data.value.recentVersions.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--gray-400)' }}>
                暂无版本记录
              </div>
            ) : (
              data.value.recentVersions.map((v) => (
                <div class="version-item" key={v.id}>
                  <div class="version-info">
                    <h4>{v.term_zh} · {v.version}</h4>
                    <p>{v.created_by} · {v.change_reason}</p>
                  </div>
                  <span class={`version-badge ${v.is_enabled ? 'badge-enabled' : 'badge-draft'}`}>
                    {v.is_enabled ? '已启用' : '草稿'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div class="panel">
          <div class="panel-header">领域分布</div>
          <div class="panel-body">
            {data.value.domains.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--gray-400)' }}>
                暂无领域数据
              </div>
            ) : (
              data.value.domains.map((d) => (
                <div class="domain-item" key={d.domain}>
                  <span>{d.domain}</span>
                  <span style={{ fontWeight: 600, color: 'var(--primary)' }}>{d.count} 条</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
});
