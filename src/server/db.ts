/**
 * 内存数据存储 - 兼容所有环境
 * 生产环境可替换为 SQLite 或其他持久化方案
 */

export interface TermEntry {
  id: number;
  term_zh: string;
  term_en: string;
  term_ja?: string;
  term_ko?: string;
  domain: string;
  note?: string;
  created_at: string;
  updated_at: string;
}

export interface TermVersion {
  id: number;
  entry_id: number;
  version: string;
  term_zh: string;
  term_en: string;
  term_ja?: string;
  term_ko?: string;
  domain: string;
  note?: string;
  change_reason: string;
  created_by: string;
  created_at: string;
  is_enabled: number;
}

export interface ReviewRecord {
  id: number;
  version_id: number;
  entry_id: number;
  reviewer: string;
  review_result: 'approved' | 'rejected' | 'needs_modification';
  comments?: string;
  reviewed_at: string;
}

export interface RollbackLog {
  id: number;
  entry_id: number;
  from_version: string;
  to_version: string;
  reason: string;
  operator: string;
  created_at: string;
}

// 内存数据存储
let entries: TermEntry[] = [];
let versions: TermVersion[] = [];
let reviews: ReviewRecord[] = [];
let rollbacks: RollbackLog[] = [];

// 自增 ID
let nextEntryId = 1;
let nextVersionId = 1;
let nextReviewId = 1;
let nextRollbackId = 1;

export function initSampleData() {
  if (entries.length > 0) return;

  const now = new Date().toISOString();

  // 示例术语条目
  const sampleEntries: TermEntry[] = [
    {
      id: 1,
      term_zh: '人工智能',
      term_en: 'Artificial Intelligence',
      term_ja: '人工知能',
      term_ko: '인공지능',
      domain: '技术',
      note: 'IT领域标准术语',
      created_at: now,
      updated_at: now,
    },
    {
      id: 2,
      term_zh: '机器学习',
      term_en: 'Machine Learning',
      term_ja: '機械学習',
      term_ko: '머신러닝',
      domain: '技术',
      note: 'AI子领域',
      created_at: now,
      updated_at: now,
    },
    {
      id: 3,
      term_zh: '深度学习',
      term_en: 'Deep Learning',
      term_ja: '深層学習',
      term_ko: '딥러닝',
      domain: '技术',
      note: '神经网络相关',
      created_at: now,
      updated_at: now,
    },
    {
      id: 4,
      term_zh: '自然语言处理',
      term_en: 'Natural Language Processing',
      term_ja: '自然言語処理',
      term_ko: '자연어처리',
      domain: '技术',
      note: 'NLP标准译法',
      created_at: now,
      updated_at: now,
    },
    {
      id: 5,
      term_zh: '用户体验',
      term_en: 'User Experience',
      term_ja: 'ユーザーエクスペリエンス',
      term_ko: '사용자 경험',
      domain: '产品',
      note: 'UX标准术语',
      created_at: now,
      updated_at: now,
    },
  ];

  entries = sampleEntries;
  nextEntryId = 6;

  // 示例版本
  const sampleVersions: TermVersion[] = [
    {
      id: 1,
      entry_id: 1,
      version: 'v1.0',
      term_zh: '人工智能',
      term_en: 'AI',
      term_ja: '人工知能',
      term_ko: '인공지능',
      domain: '技术',
      note: '初始录入',
      change_reason: '初始录入',
      created_by: '李译员',
      created_at: now,
      is_enabled: 0,
    },
    {
      id: 2,
      entry_id: 1,
      version: 'v1.1',
      term_zh: '人工智能',
      term_en: 'Artificial Intelligence',
      term_ja: '人工知能',
      term_ko: '인공지능',
      domain: '技术',
      note: 'IT领域标准术语',
      change_reason: '调整英文表述，与ISO标准对齐',
      created_by: '李译员',
      created_at: now,
      is_enabled: 1,
    },
    {
      id: 3,
      entry_id: 2,
      version: 'v1.0',
      term_zh: '机器学习',
      term_en: 'Machine Learning',
      term_ja: '機械学習',
      term_ko: '머신러닝',
      domain: '技术',
      note: 'AI子领域',
      change_reason: '初始录入',
      created_by: '王审校',
      created_at: now,
      is_enabled: 1,
    },
    {
      id: 4,
      entry_id: 3,
      version: 'v1.0',
      term_zh: '深度学习',
      term_en: 'Deep Learning',
      term_ja: '深層学習',
      term_ko: '',
      domain: '技术',
      note: '神经网络相关',
      change_reason: '初始录入',
      created_by: '张译员',
      created_at: now,
      is_enabled: 0,
    },
    {
      id: 5,
      entry_id: 3,
      version: 'v1.1',
      term_zh: '深度学习',
      term_en: 'Deep Learning',
      term_ja: '深層学習',
      term_ko: '딥러닝',
      domain: '技术',
      note: '神经网络相关',
      change_reason: '补充韩语翻译',
      created_by: '张译员',
      created_at: now,
      is_enabled: 0,
    },
    {
      id: 6,
      entry_id: 3,
      version: 'v1.2',
      term_zh: '深度学习',
      term_en: 'Deep Learning',
      term_ja: '深層学習',
      term_ko: '딥러닝',
      domain: '技术',
      note: '神经网络相关',
      change_reason: '审校通过，正式启用',
      created_by: '王审校',
      created_at: now,
      is_enabled: 1,
    },
    {
      id: 7,
      entry_id: 4,
      version: 'v1.0',
      term_zh: '自然语言处理',
      term_en: 'Natural Language Processing',
      term_ja: '自然言語処理',
      term_ko: '자연어처리',
      domain: '技术',
      note: 'NLP标准译法',
      change_reason: '初始录入',
      created_by: '李译员',
      created_at: now,
      is_enabled: 1,
    },
    {
      id: 8,
      entry_id: 5,
      version: 'v1.0',
      term_zh: '用户体验',
      term_en: 'User Experience',
      term_ja: 'ユーザーエクスペリエンス',
      term_ko: '사용자 경험',
      domain: '产品',
      note: 'UX标准术语',
      change_reason: '初始录入',
      created_by: '张译员',
      created_at: now,
      is_enabled: 1,
    },
  ];

  versions = sampleVersions;
  nextVersionId = 9;

  // 示例审核记录
  reviews = [
    {
      id: 1,
      version_id: 6,
      entry_id: 3,
      reviewer: '王审校',
      review_result: 'approved',
      comments: '术语准确，符合行业标准',
      reviewed_at: now,
    },
  ];
  nextReviewId = 2;
}

// CRUD 操作
export function getEntries(): TermEntry[] {
  return [...entries];
}

export function getEntryById(id: number): TermEntry | undefined {
  return entries.find(e => e.id === id);
}

export function createEntry(data: Omit<TermEntry, 'id' | 'created_at' | 'updated_at'>): TermEntry {
  const now = new Date().toISOString();
  const entry: TermEntry = {
    ...data,
    id: nextEntryId++,
    created_at: now,
    updated_at: now,
  };
  entries.push(entry);
  return entry;
}

export function getVersionsByEntryId(entryId: number): TermVersion[] {
  return versions.filter(v => v.entry_id === entryId).sort((a, b) => 
    new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

export function getVersionById(id: number): TermVersion | undefined {
  return versions.find(v => v.id === id);
}

export function createVersion(data: Omit<TermVersion, 'id' | 'created_at'>): TermVersion {
  const now = new Date().toISOString();
  const version: TermVersion = {
    ...data,
    id: nextVersionId++,
    created_at: now,
  };
  versions.push(version);
  return version;
}

export function enableVersion(entryId: number, versionId: number): void {
  versions = versions.map(v => {
    if (v.entry_id === entryId) {
      return { ...v, is_enabled: v.id === versionId ? 1 : 0 };
    }
    return v;
  });
}

export function getNextVersion(entryId: number): string {
  const entryVersions = versions.filter(v => v.entry_id === entryId);
  if (entryVersions.length === 0) return 'v1.0';
  
  const maxVer = Math.max(...entryVersions.map(v => {
    const match = v.version.match(/v(\d+\.\d+)/);
    return match ? parseFloat(match[1]) : 0;
  }));
  
  return `v${(maxVer + 0.1).toFixed(1)}`;
}

export function getPendingVersions(): TermVersion[] {
  return versions.filter(v => v.is_enabled === 0).sort((a, b) => 
    new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

export function getReviews(): ReviewRecord[] {
  return [...reviews].sort((a, b) => 
    new Date(b.reviewed_at).getTime() - new Date(a.reviewed_at).getTime()
  );
}

export function createReview(data: Omit<ReviewRecord, 'id' | 'reviewed_at'>): ReviewRecord {
  const now = new Date().toISOString();
  const review: ReviewRecord = {
    ...data,
    id: nextReviewId++,
    reviewed_at: now,
  };
  reviews.push(review);
  return review;
}

export function getRollbacks(): RollbackLog[] {
  return [...rollbacks].sort((a, b) => 
    new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

export function createRollback(data: Omit<RollbackLog, 'id' | 'created_at'>): RollbackLog {
  const now = new Date().toISOString();
  const rollback: RollbackLog = {
    ...data,
    id: nextRollbackId++,
    created_at: now,
  };
  rollbacks.push(rollback);
  return rollback;
}

// 统计数据
export function getStats() {
  return {
    entries: entries.length,
    versions: versions.length,
    enabled: versions.filter(v => v.is_enabled === 1).length,
    reviews: reviews.length,
  };
}

// 按领域分组统计
export function getStatsByDomain(): { domain: string; count: number }[] {
  const domainMap = new Map<string, number>();
  entries.forEach(e => {
    domainMap.set(e.domain, (domainMap.get(e.domain) || 0) + 1);
  });
  return Array.from(domainMap.entries()).map(([domain, count]) => ({ domain, count }));
}
