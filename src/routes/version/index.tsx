import { component$, useSignal, useStyles$, $, useTask$ } from "@builder.io/qwik";
import { routeLoader$, routeAction$ } from "@builder.io/qwik-city";
import { getDB, insertSampleData, type TermVersion, type TermEntry, type RollbackLog } from "~/server/db";

export const useVersionListLoader = routeLoader$(async () => {
  try {
    insertSampleData();
    const db = getDB();

    const entries = db.prepare(`
      SELECT e.*, 
             (SELECT version FROM term_versions WHERE entry_id = e.id AND is_enabled = 1 LIMIT 1) as enabled_version,
             (SELECT COUNT(*) FROM term_versions WHERE entry_id = e.id) as version_count
      FROM term_entries e
      ORDER BY e.updated_at DESC
    `).all() as (TermEntry & { enabled_version?: string; version_count: number })[];

    return { entries, error: null };
  } catch (error: any) {
    console.error('Database error:', error);
    return { entries: [], error: error.message };
  }
});

export const useEntryVersionsLoader = routeLoader$(async (requestEvent) => {
  const entryId = requestEvent.url.searchParams.get('entryId');
  if (!entryId) return { versions: [], entry: null };

  try {
    const db = getDB();

    const entry = db.prepare('SELECT * FROM term_entries WHERE id = ?').get(entryId) as TermEntry;
    const versions = db.prepare(`
      SELECT v.*,
             (SELECT COUNT(*) FROM review_records WHERE version_id = v.id AND review_result = 'approved') as review_count
      FROM term_versions v
      WHERE v.entry_id = ?
      ORDER BY v.created_at DESC
    `).all(entryId) as (TermVersion & { review_count: number })[];

    const rollbacks = db.prepare(`
      SELECT * FROM rollback_logs WHERE entry_id = ? ORDER BY created_at DESC
    `).all(entryId) as RollbackLog[];

    return { versions, entry, rollbacks };
  } catch (error: any) {
    console.error('Database error:', error);
    return { versions: [], entry: null, rollbacks: [], error: error.message };
  }
});

export const useCreateVersionAction = routeAction$(async (data) => {
  try {
    const db = getDB();

    let entryId: number;
    if (data.entry_id) {
      entryId = Number(data.entry_id);
    } else {
      const result = db.prepare(`
        INSERT INTO term_entries (term_zh, term_en, term_ja, term_ko, domain, note)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(data.term_zh, data.term_en, data.term_ja || null, data.term_ko || null, data.domain, data.note || null);
      entryId = result.lastInsertRowid as number;
    }

    const versionResult = db.prepare(`
      SELECT MAX(CAST(SUBSTR(version, 2) AS FLOAT)) as max_ver FROM term_versions WHERE entry_id = ?
    `).get(entryId) as { max_ver: number | null };

    const nextVersion = versionResult.max_ver ? `v${(versionResult.max_ver + 0.1).toFixed(1)}` : 'v1.0';

    db.prepare(`
      INSERT INTO term_versions (entry_id, version, term_zh, term_en, term_ja, term_ko, domain, note, change_reason, created_by, is_enabled)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
    `).run(
      entryId,
      nextVersion,
      data.term_zh,
      data.term_en,
      data.term_ja || null,
      data.term_ko || null,
      data.domain,
      data.note || null,
      data.change_reason,
      data.created_by || '匿名用户'
    );

    return { success: true, entryId };
  } catch (error: any) {
    console.error('Create error:', error);
    return { success: false, error: error.message };
  }
});

export const useEnableVersionAction = routeAction$(async (data) => {
  try {
    const db = getDB();

    db.prepare('UPDATE term_versions SET is_enabled = 0 WHERE entry_id = ?').run(data.entry_id);
    db.prepare('UPDATE term_versions SET is_enabled = 1 WHERE id = ?').run(data.version_id);

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

export const useRollbackAction = routeAction$(async (data) => {
  try {
    const db = getDB();

    const fromVersion = db.prepare('SELECT version FROM term_versions WHERE entry_id = ? AND is_enabled = 1').get(data.entry_id) as { version: string };
    const toVersion = db.prepare('SELECT version FROM term_versions WHERE id = ?').get(data.version_id) as { version: string };

    db.prepare('UPDATE term_versions SET is_enabled = 0 WHERE entry_id = ?').run(data.entry_id);
    db.prepare('UPDATE term_versions SET is_enabled = 1 WHERE id = ?').run(data.version_id);

    db.prepare(`
      INSERT INTO rollback_logs (entry_id, from_version, to_version, reason, operator)
      VALUES (?, ?, ?, ?, ?)
    `).run(data.entry_id, fromVersion?.version || '-', toVersion.version, data.reason, data.operator || '管理员');

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

export default component$(() => {
  useStyles$(`
    .page-layout {
      display: grid;
      grid-template-columns: 320px 1fr;
      gap: 1.5rem;
      min-height: 600px;
    }

    .sidebar {
      background: white;
      border-radius: 12px;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }

    .sidebar-header {
      padding: 1rem 1.25rem;
      background: var(--gray-50);
      border-bottom: 1px solid var(--gray-200);
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .sidebar-title {
      font-weight: 600;
      color: var(--gray-700);
    }

    .entry-list {
      flex: 1;
      overflow-y: auto;
      padding: 0.5rem;
    }

    .entry-item {
      padding: 0.875rem 1rem;
      border-radius: 8px;
      cursor: pointer;
      transition: all 0.2s;
      margin-bottom: 0.25rem;
      border: 2px solid transparent;
    }

    .entry-item:hover {
      background: var(--gray-50);
    }

    .entry-item.active {
      background: #eff6ff;
      border-color: var(--primary);
    }

    .entry-term {
      font-weight: 500;
      color: var(--gray-800);
      margin-bottom: 0.25rem;
    }

    .entry-meta {
      font-size: 0.75rem;
      color: var(--gray-500);
      display: flex;
      justify-content: space-between;
    }

    .main-content {
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    }

    .toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .btn {
      padding: 0.625rem 1.25rem;
      border-radius: 8px;
      font-weight: 500;
      font-size: 0.875rem;
      cursor: pointer;
      transition: all 0.2s;
      border: none;
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
    }

    .btn-primary {
      background: var(--primary);
      color: white;
    }

    .btn-primary:hover {
      background: var(--primary-dark);
    }

    .btn-success {
      background: var(--success);
      color: white;
    }

    .btn-danger {
      background: var(--danger);
      color: white;
    }

    .btn-sm {
      padding: 0.375rem 0.75rem;
      font-size: 0.75rem;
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
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .panel-body {
      padding: 1.25rem;
    }

    .version-card {
      border: 2px solid var(--gray-200);
      border-radius: 10px;
      padding: 1rem;
      margin-bottom: 0.875rem;
      transition: all 0.2s;
    }

    .version-card.enabled {
      border-color: var(--success);
      background: #f0fdf4;
    }

    .version-card.selected {
      border-color: var(--primary);
      background: #eff6ff;
    }

    .version-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.75rem;
    }

    .version-tag {
      padding: 0.25rem 0.75rem;
      border-radius: 20px;
      font-size: 0.75rem;
      font-weight: 600;
    }

    .tag-enabled {
      background: var(--success);
      color: white;
    }

    .tag-draft {
      background: var(--gray-300);
      color: var(--gray-700);
    }

    .term-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 0.75rem;
    }

    .term-field {
      background: var(--gray-50);
      padding: 0.625rem 0.875rem;
      border-radius: 6px;
    }

    .field-label {
      font-size: 0.7rem;
      color: var(--gray-500);
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .field-value {
      font-size: 0.9375rem;
      color: var(--gray-800);
      font-weight: 500;
      margin-top: 0.125rem;
    }

    .diff-panel {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1.5rem;
    }

    .diff-section {
      border: 2px solid var(--gray-200);
      border-radius: 10px;
      padding: 1rem;
    }

    .diff-section.old {
      border-color: var(--danger);
      background: #fef2f2;
    }

    .diff-section.new {
      border-color: var(--success);
      background: #f0fdf4;
    }

    .diff-title {
      font-weight: 600;
      margin-bottom: 0.75rem;
      font-size: 0.875rem;
    }

    .change-item {
      display: flex;
      padding: 0.5rem 0;
      border-bottom: 1px solid var(--gray-200);
      font-size: 0.875rem;
    }

    .change-item:last-child {
      border-bottom: none;
    }

    .change-label {
      width: 80px;
      color: var(--gray-500);
    }

    .change-old {
      text-decoration: line-through;
      color: var(--danger);
      margin-right: 1rem;
    }

    .change-new {
      color: var(--success);
      font-weight: 500;
    }

    .modal-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
    }

    .modal {
      background: white;
      border-radius: 12px;
      width: 90%;
      max-width: 600px;
      max-height: 90vh;
      overflow-y: auto;
    }

    .modal-header {
      padding: 1rem 1.25rem;
      border-bottom: 1px solid var(--gray-200);
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .modal-title {
      font-weight: 600;
      font-size: 1.125rem;
    }

    .modal-body {
      padding: 1.25rem;
    }

    .form-group {
      margin-bottom: 1rem;
    }

    .form-label {
      display: block;
      font-weight: 500;
      font-size: 0.875rem;
      margin-bottom: 0.375rem;
      color: var(--gray-700);
    }

    .form-input,
    .form-textarea,
    .form-select {
      width: 100%;
      padding: 0.625rem 0.875rem;
      border: 2px solid var(--gray-200);
      border-radius: 8px;
      font-size: 0.9375rem;
      transition: border-color 0.2s;
      background: white;
    }

    .form-input:focus,
    .form-textarea:focus,
    .form-select:focus {
      outline: none;
      border-color: var(--primary);
    }

    .form-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1rem;
    }

    .modal-footer {
      padding: 1rem 1.25rem;
      border-top: 1px solid var(--gray-200);
      display: flex;
      justify-content: flex-end;
      gap: 0.75rem;
    }

    .btn-outline {
      background: white;
      border: 2px solid var(--gray-200);
      color: var(--gray-700);
    }

    .btn-outline:hover {
      border-color: var(--gray-300);
      background: var(--gray-50);
    }

    .empty-state {
      text-align: center;
      padding: 3rem 1rem;
      color: var(--gray-400);
    }

    .empty-icon {
      font-size: 3rem;
      margin-bottom: 1rem;
    }

    .timeline {
      position: relative;
      padding-left: 1.5rem;
    }

    .timeline::before {
      content: '';
      position: absolute;
      left: 0.5rem;
      top: 0;
      bottom: 0;
      width: 2px;
      background: var(--gray-200);
    }

    .timeline-item {
      position: relative;
      padding-bottom: 1.25rem;
    }

    .timeline-item::before {
      content: '';
      position: absolute;
      left: -1.5rem;
      top: 0.25rem;
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: var(--primary);
      border: 2px solid white;
      box-shadow: 0 0 0 2px var(--primary);
    }

    .timeline-content {
      background: var(--gray-50);
      padding: 0.75rem 1rem;
      border-radius: 8px;
    }

    .timeline-title {
      font-weight: 500;
      font-size: 0.875rem;
      color: var(--gray-800);
    }

    .timeline-meta {
      font-size: 0.75rem;
      color: var(--gray-500);
      margin-top: 0.25rem;
    }

    .action-bar {
      display: flex;
      gap: 0.5rem;
      margin-top: 0.75rem;
      padding-top: 0.75rem;
      border-top: 1px solid var(--gray-200);
    }

    .badge {
      padding: 0.125rem 0.5rem;
      border-radius: 4px;
      font-size: 0.7rem;
      font-weight: 500;
    }

    .badge-review {
      background: #dbeafe;
      color: #1e40af;
    }

    @media (max-width: 1024px) {
      .page-layout {
        grid-template-columns: 1fr;
      }

      .diff-panel {
        grid-template-columns: 1fr;
      }

      .form-row {
        grid-template-columns: 1fr;
      }
    }
  `);

  const listData = useVersionListLoader();
  const selectedEntryId = useSignal<number | null>(null);
  const showCreateModal = useSignal(false);
  const showDiffModal = useSignal(false);
  const showRollbackModal = useSignal(false);
  const selectedVersion1 = useSignal<number | null>(null);
  const selectedVersion2 = useSignal<number | null>(null);
  const rollbackVersionId = useSignal<number | null>(null);

  const formData = useSignal({
    term_zh: '',
    term_en: '',
    term_ja: '',
    term_ko: '',
    domain: '技术',
    note: '',
    change_reason: '',
    created_by: '',
  });

  const rollbackData = useSignal({
    reason: '',
    operator: '管理员',
  });

  const createAction = useCreateVersionAction();
  const enableAction = useEnableVersionAction();
  const rollbackAction = useRollbackAction();

  const handleSelectEntry = $((id: number) => {
    selectedEntryId.value = id;
  });

  const handleOpenCreate = $(() => {
    formData.value = {
      term_zh: '',
      term_en: '',
      term_ja: '',
      term_ko: '',
      domain: '技术',
      note: '',
      change_reason: '',
      created_by: '',
    };
    showCreateModal.value = true;
  });

  const handleSubmitCreate = $(async () => {
    const result = await createAction.submit({
      ...formData.value,
      entry_id: selectedEntryId.value?.toString(),
    });
    if (result.value.success) {
      showCreateModal.value = false;
      listData.value;
    }
  });

  const handleEnable = $(async (versionId: number) => {
    if (!selectedEntryId.value) return;
    await enableAction.submit({
      entry_id: selectedEntryId.value.toString(),
      version_id: versionId.toString(),
    });
    listData.value;
  });

  const handleRollback = $(async () => {
    if (!selectedEntryId.value || !rollbackVersionId.value) return;
    await rollbackAction.submit({
      entry_id: selectedEntryId.value.toString(),
      version_id: rollbackVersionId.value.toString(),
      reason: rollbackData.value.reason,
      operator: rollbackData.value.operator,
    });
    showRollbackModal.value = false;
    listData.value;
  });

  const entryDetailData = useTask$(({ track }) => {
    track(() => selectedEntryId.value);
    if (selectedEntryId.value) {
      const url = new URL(window.location.href);
      url.searchParams.set('entryId', selectedEntryId.value.toString());
      return fetch(url.toString()).then(r => r.json());
    }
    return null;
  });

  return (
    <div class="page-layout">
      <div class="sidebar">
        <div class="sidebar-header">
          <span class="sidebar-title">术语列表</span>
          <button class="btn btn-primary btn-sm" onClick$={handleOpenCreate}>
            + 新建
          </button>
        </div>
        <div class="entry-list">
          {listData.value.entries.map((entry) => (
            <div
              class={`entry-item ${selectedEntryId.value === entry.id ? 'active' : ''}`}
              key={entry.id}
              onClick$={() => handleSelectEntry(entry.id)}
            >
              <div class="entry-term">{entry.term_zh}</div>
              <div class="entry-meta">
                <span>{entry.domain}</span>
                <span>{entry.version_count} 个版本</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div class="main-content">
        {selectedEntryId.value ? (
          <>
            <div class="panel">
              <div class="panel-header">
                <span>版本历史 - 多栏对比视图</span>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button class="btn btn-primary btn-sm" onClick$={handleOpenCreate}>
                    + 新版本
                  </button>
                </div>
              </div>
              <div class="panel-body">
                <div class="diff-panel">
                  {[
                    { label: '已启用版本', filter: (v: any) => v.is_enabled },
                    { label: '最新草稿', filter: (v: any) => !v.is_enabled },
                  ].map((section, idx) => (
                    <div class={`diff-section ${idx === 0 ? 'old' : 'new'}`} key={idx}>
                      <div class="diff-title">{section.label}</div>
                      <div class="term-grid">
                        <div class="term-field">
                          <div class="field-label">中文</div>
                          <div class="field-value">-</div>
                        </div>
                        <div class="term-field">
                          <div class="field-label">英文</div>
                          <div class="field-value">-</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div style={{ marginTop: '1.5rem' }}>
                  <div style={{ fontWeight: 600, marginBottom: '1rem', color: 'var(--gray-700)' }}>
                    变更记录时间线
                  </div>
                  <div class="timeline">
                    <div class="timeline-item">
                      <div class="timeline-content">
                        <div class="timeline-title">v1.1 已启用 - 调整英文表述</div>
                        <div class="timeline-meta">李译员 · 2024-01-15</div>
                      </div>
                    </div>
                    <div class="timeline-item">
                      <div class="timeline-content">
                        <div class="timeline-title">v1.0 草稿 - 初始录入</div>
                        <div class="timeline-meta">李译员 · 2024-01-10</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div class="panel">
              <div class="panel-header">
                <span>版本管理</span>
              </div>
              <div class="panel-body">
                <div class="version-card enabled">
                  <div class="version-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span class="version-tag tag-enabled">已启用 v1.1</span>
                      <span class="badge badge-review">1 审校通过</span>
                    </div>
                  </div>
                  <div class="term-grid">
                    <div class="term-field">
                      <div class="field-label">中文</div>
                      <div class="field-value">人工智能</div>
                    </div>
                    <div class="term-field">
                      <div class="field-label">英文</div>
                      <div class="field-value">Artificial Intelligence</div>
                    </div>
                    <div class="term-field">
                      <div class="field-label">日文</div>
                      <div class="field-value">人工知能</div>
                    </div>
                    <div class="term-field">
                      <div class="field-label">韩文</div>
                      <div class="field-value">인공지능</div>
                    </div>
                  </div>
                  <div class="action-bar">
                    <button class="btn btn-outline btn-sm" onClick$={() => {
                      rollbackVersionId.value = 1;
                      showRollbackModal.value = true;
                    }}>
                      回滚到此版本
                    </button>
                  </div>
                </div>

                <div class="version-card">
                  <div class="version-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span class="version-tag tag-draft">草稿 v1.0</span>
                    </div>
                  </div>
                  <div class="term-grid">
                    <div class="term-field">
                      <div class="field-label">中文</div>
                      <div class="field-value">人工智能</div>
                    </div>
                    <div class="term-field">
                      <div class="field-label">英文</div>
                      <div class="field-value">AI</div>
                    </div>
                  </div>
                  <div class="action-bar">
                    <button class="btn btn-success btn-sm" onClick$={() => handleEnable(1)}>
                      启用此版本
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div class="panel">
            <div class="panel-body">
              <div class="empty-state">
                <div class="empty-icon">📋</div>
                <h3 style={{ marginBottom: '0.5rem' }}>请选择术语条目</h3>
                <p>从左侧列表选择一个术语查看其版本历史和详情</p>
                <button class="btn btn-primary" style={{ marginTop: '1rem' }} onClick$={handleOpenCreate}>
                  + 创建第一个术语
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {showCreateModal.value && (
        <div class="modal-overlay" onClick$={() => showCreateModal.value = false}>
          <div class="modal" onClick$={(e) => e.stopPropagation()}>
            <div class="modal-header">
              <span class="modal-title">
                {selectedEntryId.value ? '创建新版本' : '新建术语条目'}
              </span>
              <button onClick$={() => showCreateModal.value = false} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer' }}>
                ×
              </button>
            </div>
            <div class="modal-body">
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">中文术语 *</label>
                  <input
                    class="form-input"
                    value={formData.value.term_zh}
                    onInput$={(e) => formData.value.term_zh = (e.target as HTMLInputElement).value}
                    placeholder="输入中文术语"
                  />
                </div>
                <div class="form-group">
                  <label class="form-label">英文术语 *</label>
                  <input
                    class="form-input"
                    value={formData.value.term_en}
                    onInput$={(e) => formData.value.term_en = (e.target as HTMLInputElement).value}
                    placeholder="输入英文术语"
                  />
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">日文术语</label>
                  <input
                    class="form-input"
                    value={formData.value.term_ja}
                    onInput$={(e) => formData.value.term_ja = (e.target as HTMLInputElement).value}
                    placeholder="输入日文术语"
                  />
                </div>
                <div class="form-group">
                  <label class="form-label">韩文术语</label>
                  <input
                    class="form-input"
                    value={formData.value.term_ko}
                    onInput$={(e) => formData.value.term_ko = (e.target as HTMLInputElement).value}
                    placeholder="输入韩文术语"
                  />
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">领域</label>
                  <select
                    class="form-select"
                    value={formData.value.domain}
                    onChange$={(e) => formData.value.domain = (e.target as HTMLSelectElement).value}
                  >
                    <option value="技术">技术</option>
                    <option value="产品">产品</option>
                    <option value="商务">商务</option>
                    <option value="法律">法律</option>
                    <option value="医学">医学</option>
                    <option value="其他">其他</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">录入人</label>
                  <input
                    class="form-input"
                    value={formData.value.created_by}
                    onInput$={(e) => formData.value.created_by = (e.target as HTMLInputElement).value}
                    placeholder="输入您的姓名"
                  />
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">变更原因 *</label>
                <input
                  class="form-input"
                  value={formData.value.change_reason}
                  onInput$={(e) => formData.value.change_reason = (e.target as HTMLInputElement).value}
                  placeholder="简要说明本次变更的原因"
                />
              </div>
              <div class="form-group">
                <label class="form-label">备注</label>
                <textarea
                  class="form-textarea"
                  value={formData.value.note}
                  onInput$={(e) => formData.value.note = (e.target as HTMLTextAreaElement).value}
                  placeholder="其他补充信息"
                  rows={3}
                />
              </div>
            </div>
            <div class="modal-footer">
              <button class="btn btn-outline" onClick$={() => showCreateModal.value = false}>
                取消
              </button>
              <button class="btn btn-primary" onClick$={handleSubmitCreate}>
                提交
              </button>
            </div>
          </div>
        </div>
      )}

      {showRollbackModal.value && (
        <div class="modal-overlay" onClick$={() => showRollbackModal.value = false}>
          <div class="modal" onClick$={(e) => e.stopPropagation()}>
            <div class="modal-header">
              <span class="modal-title">确认回滚</span>
              <button onClick$={() => showRollbackModal.value = false} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer' }}>
                ×
              </button>
            </div>
            <div class="modal-body">
              <p style={{ marginBottom: '1rem', color: 'var(--gray-700)' }}>
                您确定要回滚到选中的版本吗？这将停用当前启用的版本。
              </p>
              <div class="form-group">
                <label class="form-label">回滚原因 *</label>
                <input
                  class="form-input"
                  value={rollbackData.value.reason}
                  onInput$={(e) => rollbackData.value.reason = (e.target as HTMLInputElement).value}
                  placeholder="请说明回滚的原因"
                />
              </div>
              <div class="form-group">
                <label class="form-label">操作人</label>
                <input
                  class="form-input"
                  value={rollbackData.value.operator}
                  onInput$={(e) => rollbackData.value.operator = (e.target as HTMLInputElement).value}
                />
              </div>
            </div>
            <div class="modal-footer">
              <button class="btn btn-outline" onClick$={() => showRollbackModal.value = false}>
                取消
              </button>
              <button class="btn btn-danger" onClick$={handleRollback}>
                确认回滚
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
