import { component$, useSignal, useStyles$, $ } from "@builder.io/qwik";
import { routeLoader$, routeAction$ } from "@builder.io/qwik-city";
import { getDB, insertSampleData, type TermVersion, type ReviewRecord, type RollbackLog } from "~/server/db";

export const useReviewListLoader = routeLoader$(async () => {
  try {
    insertSampleData();
    const db = getDB();

    const pendingVersions = db.prepare(`
      SELECT v.*, e.term_zh, e.domain
      FROM term_versions v
      JOIN term_entries e ON v.entry_id = e.id
      WHERE v.is_enabled = 0
      ORDER BY v.created_at DESC
    `).all() as (TermVersion & { term_zh: string; domain: string })[];

    const reviewedVersions = db.prepare(`
      SELECT r.*, v.version, v.term_zh, e.domain, v.created_by
      FROM review_records r
      JOIN term_versions v ON r.version_id = v.id
      JOIN term_entries e ON v.entry_id = e.id
      ORDER BY r.reviewed_at DESC
      LIMIT 20
    `).all() as (ReviewRecord & { version: string; term_zh: string; domain: string; created_by: string })[];

    const rollbackLogs = db.prepare(`
      SELECT rl.*, e.term_zh
      FROM rollback_logs rl
      JOIN term_entries e ON rl.entry_id = e.id
      ORDER BY rl.created_at DESC
      LIMIT 10
    `).all() as (RollbackLog & { term_zh: string })[];

    return { pendingVersions, reviewedVersions, rollbackLogs };
  } catch (error) {
    console.error('Database error:', error);
    return { pendingVersions: [], reviewedVersions: [], rollbackLogs: [] };
  }
});

export const useSubmitReviewAction = routeAction$(async (data) => {
  try {
    const db = getDB();

    db.prepare(`
      INSERT INTO review_records (version_id, entry_id, reviewer, review_result, comments)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      data.version_id,
      data.entry_id,
      data.reviewer,
      data.review_result,
      data.comments || null
    );

    if (data.review_result === 'approved' && data.enable_after === 'true') {
      db.prepare('UPDATE term_versions SET is_enabled = 0 WHERE entry_id = ?').run(data.entry_id);
      db.prepare('UPDATE term_versions SET is_enabled = 1 WHERE id = ?').run(data.version_id);
    }

    return { success: true };
  } catch (error: any) {
    console.error('Review error:', error);
    return { success: false, error: error.message };
  }
});

export default component$(() => {
  useStyles$(`
    .page-layout {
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
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .panel-body {
      padding: 1rem;
    }

    .version-card {
      border: 2px solid var(--gray-200);
      border-radius: 10px;
      padding: 1rem;
      margin-bottom: 0.875rem;
      transition: all 0.2s;
    }

    .version-card:hover {
      border-color: var(--primary);
    }

    .version-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 0.75rem;
    }

    .version-info h4 {
      font-size: 1rem;
      color: var(--gray-800);
      margin-bottom: 0.25rem;
    }

    .version-meta {
      font-size: 0.75rem;
      color: var(--gray-500);
    }

    .domain-tag {
      padding: 0.25rem 0.625rem;
      border-radius: 20px;
      font-size: 0.7rem;
      font-weight: 500;
      background: #e0e7ff;
      color: #4338ca;
    }

    .term-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 0.5rem;
      margin-bottom: 0.75rem;
    }

    .term-field {
      background: var(--gray-50);
      padding: 0.5rem 0.75rem;
      border-radius: 6px;
    }

    .field-label {
      font-size: 0.65rem;
      color: var(--gray-500);
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .field-value {
      font-size: 0.875rem;
      color: var(--gray-800);
      font-weight: 500;
      margin-top: 0.125rem;
    }

    .change-reason {
      background: #fffbeb;
      border-left: 3px solid #f59e0b;
      padding: 0.5rem 0.75rem;
      border-radius: 0 6px 6px 0;
      font-size: 0.8rem;
      color: var(--gray-700);
      margin-bottom: 0.75rem;
    }

    .action-bar {
      display: flex;
      gap: 0.5rem;
      padding-top: 0.75rem;
      border-top: 1px solid var(--gray-100);
    }

    .btn {
      padding: 0.5rem 1rem;
      border-radius: 8px;
      font-weight: 500;
      font-size: 0.8rem;
      cursor: pointer;
      transition: all 0.2s;
      border: none;
      display: inline-flex;
      align-items: center;
      gap: 0.375rem;
    }

    .btn-success {
      background: var(--success);
      color: white;
    }

    .btn-warning {
      background: var(--warning);
      color: white;
    }

    .btn-danger {
      background: var(--danger);
      color: white;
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

    .review-item {
      display: flex;
      gap: 1rem;
      padding: 0.875rem 0;
      border-bottom: 1px solid var(--gray-100);
    }

    .review-item:last-child {
      border-bottom: none;
    }

    .review-status {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1rem;
      flex-shrink: 0;
    }

    .status-approved {
      background: #dcfce7;
    }

    .status-rejected {
      background: #fee2e2;
    }

    .status-needs-modification {
      background: #fef3c7;
    }

    .review-content {
      flex: 1;
    }

    .review-title {
      font-weight: 500;
      color: var(--gray-800);
      font-size: 0.9rem;
    }

    .review-meta {
      font-size: 0.75rem;
      color: var(--gray-500);
      margin-top: 0.25rem;
    }

    .review-comments {
      margin-top: 0.5rem;
      padding: 0.5rem 0.75rem;
      background: var(--gray-50);
      border-radius: 6px;
      font-size: 0.8rem;
      color: var(--gray-600);
    }

    .rollback-timeline {
      position: relative;
      padding-left: 1.5rem;
    }

    .rollback-timeline::before {
      content: '';
      position: absolute;
      left: 0.5rem;
      top: 0;
      bottom: 0;
      width: 2px;
      background: var(--gray-200);
    }

    .rollback-item {
      position: relative;
      padding-bottom: 1.25rem;
    }

    .rollback-item::before {
      content: '↩';
      position: absolute;
      left: -1.5rem;
      top: 0;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      background: #fef3c7;
      border: 2px solid white;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.7rem;
      color: #d97706;
    }

    .rollback-content {
      background: var(--gray-50);
      padding: 0.75rem 1rem;
      border-radius: 8px;
    }

    .rollback-title {
      font-weight: 500;
      font-size: 0.875rem;
      color: var(--gray-800);
    }

    .rollback-meta {
      font-size: 0.75rem;
      color: var(--gray-500);
      margin-top: 0.25rem;
    }

    .rollback-reason {
      margin-top: 0.5rem;
      font-size: 0.8rem;
      color: var(--gray-600);
      font-style: italic;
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
      max-width: 500px;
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

    .form-check {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.5rem 0;
    }

    .form-check input {
      width: 18px;
      height: 18px;
    }

    .modal-footer {
      padding: 1rem 1.25rem;
      border-top: 1px solid var(--gray-200);
      display: flex;
      justify-content: flex-end;
      gap: 0.75rem;
    }

    .empty-state {
      text-align: center;
      padding: 2rem 1rem;
      color: var(--gray-400);
    }

    .empty-icon {
      font-size: 2.5rem;
      margin-bottom: 0.75rem;
    }

    .badge {
      padding: 0.125rem 0.5rem;
      border-radius: 4px;
      font-size: 0.7rem;
      font-weight: 500;
    }

    .badge-pending {
      background: #fef3c7;
      color: #92400e;
    }

    @media (max-width: 1024px) {
      .page-layout {
        grid-template-columns: 1fr;
      }
    }
  `);

  const data = useReviewListLoader();
  const showReviewModal = useSignal(false);
  const selectedVersion = useSignal<(TermVersion & { term_zh: string; domain: string }) | null>(null);
  
  const reviewForm = useSignal({
    reviewer: '',
    review_result: 'approved',
    comments: '',
    enable_after: 'true',
  });

  const reviewAction = useSubmitReviewAction();

  const handleOpenReview = $((version: any) => {
    selectedVersion.value = version;
    showReviewModal.value = true;
  });

  const handleSubmitReview = $(async () => {
    if (!selectedVersion.value) return;
    const result = await reviewAction.submit({
      version_id: selectedVersion.value.id.toString(),
      entry_id: selectedVersion.value.entry_id.toString(),
      ...reviewForm.value,
    });
    if (result.value.success) {
      showReviewModal.value = false;
      data.value;
    }
  });

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 600, color: 'var(--gray-800)', marginBottom: '0.5rem' }}>
          质检复盘中心
        </h2>
        <p style={{ color: 'var(--gray-500)', fontSize: '0.9rem' }}>
          审核术语版本变更，管理质量，记录回滚历史
        </p>
      </div>

      <div class="page-layout">
        <div>
          <div class="panel" style={{ marginBottom: '1.5rem' }}>
            <div class="panel-header">
              <span>待审核版本 ({data.value.pendingVersions.length})</span>
              <span class="badge badge-pending">需要审核</span>
            </div>
            <div class="panel-body">
              {data.value.pendingVersions.length === 0 ? (
                <div class="empty-state">
                  <div class="empty-icon">✅</div>
                  <p>所有版本已审核完成</p>
                </div>
              ) : (
                data.value.pendingVersions.map((version) => (
                  <div class="version-card" key={version.id}>
                    <div class="version-header">
                      <div class="version-info">
                        <h4>{version.term_zh} · {version.version}</h4>
                        <div class="version-meta">
                          录入人: {version.created_by} · {new Date(version.created_at).toLocaleDateString('zh-CN')}
                        </div>
                      </div>
                      <span class="domain-tag">{version.domain}</span>
                    </div>

                    <div class="term-grid">
                      <div class="term-field">
                        <div class="field-label">中文</div>
                        <div class="field-value">{version.term_zh}</div>
                      </div>
                      <div class="term-field">
                        <div class="field-label">英文</div>
                        <div class="field-value">{version.term_en}</div>
                      </div>
                      {version.term_ja && (
                        <div class="term-field">
                          <div class="field-label">日文</div>
                          <div class="field-value">{version.term_ja}</div>
                        </div>
                      )}
                      {version.term_ko && (
                        <div class="term-field">
                          <div class="field-label">韩文</div>
                          <div class="field-value">{version.term_ko}</div>
                        </div>
                      )}
                    </div>

                    <div class="change-reason">
                      <strong>变更原因:</strong> {version.change_reason}
                    </div>

                    <div class="action-bar">
                      <button class="btn btn-success" onClick$={() => handleOpenReview(version)}>
                        ✓ 通过并启用
                      </button>
                      <button class="btn btn-warning" onClick$={() => handleOpenReview(version)}>
                        ⚠ 需要修改
                      </button>
                      <button class="btn btn-danger" onClick$={() => handleOpenReview(version)}>
                        ✗ 拒绝
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div>
          <div class="panel" style={{ marginBottom: '1.5rem' }}>
            <div class="panel-header">
              <span>审核历史记录</span>
            </div>
            <div class="panel-body">
              {data.value.reviewedVersions.length === 0 ? (
                <div class="empty-state">
                  <div class="empty-icon">📋</div>
                  <p>暂无审核记录</p>
                </div>
              ) : (
                data.value.reviewedVersions.map((review) => (
                  <div class="review-item" key={review.id}>
                    <div class={`review-status status-${review.review_result}`}>
                      {review.review_result === 'approved' ? '✓' : review.review_result === 'rejected' ? '✗' : '⚠'}
                    </div>
                    <div class="review-content">
                      <div class="review-title">
                        {review.term_zh} · {review.version}
                      </div>
                      <div class="review-meta">
                        {review.reviewer} 审核 · {new Date(review.reviewed_at).toLocaleString('zh-CN')}
                      </div>
                      {review.comments && (
                        <div class="review-comments">{review.comments}</div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div class="panel">
            <div class="panel-header">
              <span>回滚历史时间线</span>
            </div>
            <div class="panel-body">
              {data.value.rollbackLogs.length === 0 ? (
                <div class="empty-state">
                  <div class="empty-icon">↩</div>
                  <p>暂无回滚记录</p>
                </div>
              ) : (
                <div class="rollback-timeline">
                  {data.value.rollbackLogs.map((log) => (
                    <div class="rollback-item" key={log.id}>
                      <div class="rollback-content">
                        <div class="rollback-title">
                          {log.term_zh}: {log.from_version} → {log.to_version}
                        </div>
                        <div class="rollback-meta">
                          {log.operator} · {new Date(log.created_at).toLocaleString('zh-CN')}
                        </div>
                        <div class="rollback-reason">
                          原因: {log.reason}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {showReviewModal.value && selectedVersion.value && (
        <div class="modal-overlay" onClick$={() => showReviewModal.value = false}>
          <div class="modal" onClick$={(e) => e.stopPropagation()}>
            <div class="modal-header">
              <span class="modal-title">审核版本: {selectedVersion.value.version}</span>
              <button onClick$={() => showReviewModal.value = false} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer' }}>
                ×
              </button>
            </div>
            <div class="modal-body">
              <div style={{ marginBottom: '1rem', padding: '0.75rem', background: '#eff6ff', borderRadius: '8px' }}>
                <strong>{selectedVersion.value.term_zh}</strong>
                <div style={{ fontSize: '0.8rem', color: 'var(--gray-600)', marginTop: '0.25rem' }}>
                  变更: {selectedVersion.value.change_reason}
                </div>
              </div>

              <div class="form-group">
                <label class="form-label">审核人</label>
                <input
                  class="form-input"
                  value={reviewForm.value.reviewer}
                  onInput$={(e) => reviewForm.value.reviewer = (e.target as HTMLInputElement).value}
                  placeholder="输入您的姓名"
                />
              </div>

              <div class="form-group">
                <label class="form-label">审核结果</label>
                <select
                  class="form-select"
                  value={reviewForm.value.review_result}
                  onChange$={(e) => reviewForm.value.review_result = (e.target as HTMLSelectElement).value}
                >
                  <option value="approved">通过 - 术语准确，符合标准</option>
                  <option value="needs_modification">需要修改 - 需要调整</option>
                  <option value="rejected">拒绝 - 不符合要求</option>
                </select>
              </div>

              <div class="form-group">
                <label class="form-label">审核意见</label>
                <textarea
                  class="form-textarea"
                  value={reviewForm.value.comments}
                  onInput$={(e) => reviewForm.value.comments = (e.target as HTMLTextAreaElement).value}
                  placeholder="请输入详细的审核意见..."
                  rows={3}
                />
              </div>

              {reviewForm.value.review_result === 'approved' && (
                <div class="form-check">
                  <input
                    type="checkbox"
                    id="enable_after"
                    checked={reviewForm.value.enable_after === 'true'}
                    onChange$={(e) => reviewForm.value.enable_after = (e.target as HTMLInputElement).checked ? 'true' : 'false'}
                  />
                  <label for="enable_after" style={{ fontSize: '0.875rem', color: 'var(--gray-700)' }}>
                    审核通过后立即启用此版本
                  </label>
                </div>
              )}
            </div>
            <div class="modal-footer">
              <button class="btn btn-outline" onClick$={() => showReviewModal.value = false}>
                取消
              </button>
              <button class="btn btn-success" onClick$={handleSubmitReview}>
                提交审核
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
