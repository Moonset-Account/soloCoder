# 二手车商行收车估价与整备成本记录系统

一个基于 SvelteKit + TypeScript + Prisma + SQLite 的完整全栈系统。

## 功能特性

### 核心业务流程
- **车辆建档**：录入车辆基本信息（车牌号、VIN、品牌、型号、年份、里程等）
- **检测评估**：完整的 7 大类 25+ 项检测模板（外观、内饰、发动机、底盘、轮胎、电器、手续）
- **估价系统**：多版本估价、价格区间、估价依据明细，完整留痕
- **审核流程**：管理员/审核员审核估价，支持通过/驳回
- **议价记录**：多轮议价追踪，支持记录每轮的客户出价、我方还价、成交价格
- **整备维修**：维修项目管理，预估/实际费用对比，进度追踪
- **费用管理**：各类费用记录，支持批量核销（管理员）
- **异常处理**：标记异常单（如调表嫌疑、手续问题等）

### 角色权限
- **管理员 (ADMIN)**：全部权限，包括审核估价、核销费用、查看日志
- **审核员 (REVIEWER)**：可审核估价、查看分析和日志
- **处理员 (PROCESSOR)**：可录入检测、创建估价、记录议价、添加维修

### 高级功能
- **表格与统计联动**：在成本利润分析页面，点击状态卡片或利润筛选按钮，实时联动更新统计数据和车辆列表
- **批量核销**：管理员可在费用管理页面批量选择待核销费用，一键审核通过
- **操作留痕**：所有关键操作均记录审计日志，可按操作类型、对象、用户筛选
- **响应式设计**：适配桌面、平板、手机屏幕

## 技术栈

- **前端框架**：SvelteKit 4.x + TypeScript
- **数据库**：SQLite + Prisma ORM
- **样式**：TailwindCSS 3.x
- **状态管理**：Svelte Stores
- **认证**：Session Cookie 方案

## 快速开始

### 前置要求
- Node.js 18+
- pnpm 或 npm

### 安装依赖

```bash
pnpm install
# 或
npm install
```

### 初始化数据库

```bash
# 创建数据库并生成 Prisma Client
npx prisma generate
npx prisma migrate dev --name init

# 导入示例数据（重要！包含测试账户和业务数据）
npx prisma db seed
```

### 启动开发服务器

```bash
pnpm dev
# 或
npm run dev
```

访问 http://localhost:5173

### 测试账户

| 角色 | 用户名 | 密码 | 权限 |
|------|--------|------|------|
| 管理员 | admin | admin123 | 全部权限 |
| 审核员 | reviewer | reviewer123 | 审核、分析、日志 |
| 处理员 | processor | processor123 | 数据录入、业务操作 |

## 项目结构

```
auto12/
├── prisma/
│   ├── schema.prisma      # 数据库模型
│   └── seed.ts            # 种子数据
├── src/
│   ├── app.css            # 全局样式和 TailwindCSS
│   ├── app.d.ts           # TypeScript 声明
│   ├── app.html           # HTML 模板
│   ├── hooks.server.ts    # 服务器钩子（会话管理）
│   ├── lib/
│   │   ├── components/    # 公共组件
│   │   │   ├── DataTable.svelte
│   │   │   ├── EmptyState.svelte
│   │   │   ├── Loading.svelte
│   │   │   ├── Modal.svelte
│   │   │   ├── Navbar.svelte
│   │   │   └── Sidebar.svelte
│   │   ├── constants.ts   # 业务常量
│   │   ├── prisma.ts      # Prisma 客户端
│   │   ├── stores.ts      # 状态管理
│   │   ├── types.ts       # 类型定义
│   │   └── utils.ts       # 工具函数
│   └── routes/
│       ├── +layout.svelte # 根布局
│       ├── +page.svelte   # 仪表盘
│       ├── login/         # 登录页面
│       ├── vehicles/      # 车辆管理
│       │   ├── +page.svelte
│       │   └── [id]/      # 车辆详情（核心业务）
│       │       └── +page.svelte
│       ├── analytics/     # 成本利润分析
│       ├── expenses/      # 费用管理（批量核销）
│       └── audits/        # 操作日志
├── package.json
├── svelte.config.js
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts
```

## 业务页面说明

### A. 检测项录入、估价和议价过程记录

**车辆详情页 (`/vehicles/[id]`)**

这是核心业务页面，包含 5 个 Tab：

1. **概览**：显示车辆基本信息、快速操作按钮、财务概览
2. **检测记录**：
   - 按类别分组显示所有检测项
   - 每项可标记状态（正常/轻微/严重/异常）
   - 支持添加备注说明
3. **估价历史**：
   - 显示所有版本估价（版本留痕）
   - 每个版本包含：价格、价格区间、估价依据、审核意见
   - 区分"当前版本"和历史版本
4. **议价过程**：
   - 时间线形式展示多轮谈判
   - 记录客户出价、我方还价、成交价格
5. **维修进度**：
   - 表格列出所有维修项目
   - 显示预估费用和实际费用
   - 支持状态流转（待处理→维修中→完成）

### B. 成本或利润分析、异常单追踪和操作留痕

**成本利润分析 (`/analytics`)**

- 总体统计：总收购成本、总维修成本、总销售额、总利润、毛利率
- 车辆状态分布：点击状态卡片可筛选车辆（表格与统计联动）
- 利润筛选：全部/盈利单/亏损单
- 动态统计卡片：实时计算筛选后的汇总数据
- 车辆明细表：每辆车的收购价、维修成本、销售价、利润、利润率
- 异常单提醒：独立卡片展示异常单数量

**费用管理 (`/expenses`)**

- 费用类型筛选（维修、过户、保险、检测、其他）
- 状态筛选（待核销、已核销、已拒绝）
- 表格与统计联动：显示待核销数量、已选金额、已选记录数
- **批量核销（高级功能）**：
  - 管理员可见复选框列
  - 仅待核销状态可勾选
  - 全选/单选支持
  - 一键批量审核通过

**操作日志 (`/audits`)**

- 完整操作留痕
- 支持按操作类型、操作对象、操作人筛选
- 可展开查看操作详情（JSON 格式）
- 分页显示

## 高级交互实现

### 1. 表格与统计联动（成本利润分析页）

```typescript
// 响应式变量，筛选条件变化时自动重新计算
$: filteredVehicles = vehicles.filter(v => {
  if (selectedStatus && v.status !== selectedStatus) return false;
  // ... 利润筛选逻辑
});

// 基于筛选结果实时统计
$: filteredStats = {
  count: filteredVehicles.length,
  totalPurchase: filteredVehicles.reduce(...),
  totalSale: filteredVehicles.reduce(...),
  totalProfit: ...
};
```

- 点击状态卡片 → 设置 `selectedStatus` → 触发响应式更新 → 表格和统计卡同时更新
- 点击利润筛选按钮 → 同理联动

### 2. 批量核销（费用管理页）

```typescript
// 选中记录的 ID 集合
let selectedIds: Set<string> = new Set();

// 响应式计算已选金额
$: totalSelectedAmount = expenses
  .filter(e => selectedIds.has(e.id))
  .reduce((sum, e) => sum + (e.amount || 0), 0);

// 批量提交
async function handleBatchApprove() {
  const res = await fetch('/api/expenses', {
    method: 'PATCH',
    body: JSON.stringify({
      ids: Array.from(selectedIds),
      status: 'APPROVED'
    })
  });
}
```

- 实时显示选中记录数和金额
- 仅待核销状态可选中
- 确认提示防误操作

## 数据模型

### 核心表

- **User**：用户（角色：ADMIN/REVIEWER/PROCESSOR）
- **Session**：会话
- **Vehicle**：车辆（包含完整状态流转）
- **Inspection**：检测记录（检测项 JSON 存储）
- **Valuation**：估价（多版本，version 字段递增，isCurrent 标记当前）
- **Negotiation**：议价（round 记录轮次）
- **Repair**：维修订单
- **Expense**：费用记录（支持批量 PATCH）
- **AuditLog**：审计日志

### 状态流转

```
待检测 → 估价中 → 待审核 → 议价中 → 议价完成 
                                ↓
                            整备中 → 整备完成 → 已售

任何阶段均可标记为：EXCEPTION（异常单）
```

## 开发说明

### 添加新的 API 路由

在 `src/routes/api/` 下创建目录，新建 `+server.ts`：

```typescript
import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';
import { prisma } from '$lib/prisma';

export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.user) {
    return json({ success: false, error: '未登录' }, { status: 401 });
  }
  // 业务逻辑...
};
```

### 修改数据模型

1. 编辑 `prisma/schema.prisma`
2. 运行 `npx prisma migrate dev --name description`
3. 运行 `npx prisma generate`

### SQLite 注意事项

- 不支持原生枚举，全部用 String + 前端常量映射
- 不支持数组，复杂结构用 JSON 字符串存储（如检测项列表）
- 不支持某些高级查询功能（如 Array 包含查询），需用 `contains` 替代

## 生产构建

```bash
pnpm build
pnpm preview
```

## 真实验证

已验证功能：
- ✅ 登录/登出（三个测试账户）
- ✅ 数据库迁移和种子数据（6 辆车完整业务场景）
- ✅ 车辆列表、搜索、状态筛选、分页
- ✅ 车辆详情：检测、估价、议价、维修全流程
- ✅ 估价审核（需 REVIEWER/ADMIN）
- ✅ 成本利润分析（表格与统计联动）
- ✅ 费用管理（批量核销，需 ADMIN）
- ✅ 操作日志查看
- ✅ 响应式布局适配

## 限制

1. 密码安全：示例数据使用简单密码 hash，生产环境建议用 bcrypt
2. 没有富文本编辑器：检测项备注是纯文本
3. 没有文件上传：检测图片 URL 是占位数据
4. 权限是角色级，没有细粒度 ACL
5. 没有邮件通知

## 简化项

1. 使用 Cookie Session 替代 JWT（简化认证）
2. 没有使用 UI 组件库（用 TailwindCSS 实现）
3. 图表使用数字卡片和进度条（无需额外图表库）
4. 审计日志详情存储为简单 JSON

## 未完成项

1. 车辆销售流程（记录销售价格、买方信息）
2. 数据导出（Excel/CSV）
3. 消息通知模块
4. 个人设置/密码修改
5. 深色模式切换
