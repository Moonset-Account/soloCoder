# 咖啡厅原材料保质期与每日报损统计系统

基于 SvelteKit + TypeScript + Prisma + SQLite 的全栈库存管理系统

## 技术栈

- **前端框架**: SvelteKit 2.x
- **类型系统**: TypeScript 5.x
- **ORM**: Prisma 5.x
- **数据库**: SQLite
- **样式**: Tailwind CSS 3.x
- **图表**: Chart.js 4.x
- **图标**: lucide-svelte

## 功能特性

### 1. 入库/盘点管理
- 原材料信息管理（名称、分类、SKU、单位、安全库存、预警天数）
- 批次管理（批次号、生产日期、有效期、供应商、数量、单价）
- 批次状态高亮显示（正常、即将过期、已过期、已用完）
- 库存实时汇总与安全库存预警
- 多条件筛选与搜索

### 2. 批次管理与台账追踪
- 批次状态自动更新（基于有效期）
- 剩余天数控件高亮（7天内、30天内、已过期）
- 完整的库存变更记录（入库、出库、调整、损耗、调拨）
- 操作人、时间、备注完整记录
- 单据号关联追溯

### 3. 损耗统计与成本分析
- 报损原因分类（过期、损坏、质量问题、生产过量、其他）
- 损耗金额汇总与按原因统计
- 损耗明细查询与筛选
- 损耗成本自动核算

### 4. 预警分析与补货建议
- 有效期预警（7天、30天、已过期分类）
- 库存不足预警
- 基于历史用量的智能补货建议
- 预计补货费用计算
- 异常批次快速处理入口

### 5. 角色权限视图
- 管理员视图：完整功能访问
- 仓储人员视图：入库、盘点、报损操作
- 普通员工视图：查看权限

### 6. 高级交互
- 多条件批量筛选（分类、状态、有效期范围）
- 响应式设计，支持移动端
- 实时数据联动

## 项目结构

```
.
├── prisma/
│   ├── schema.prisma    # 数据模型定义
│   └── seed.ts          # 数据库种子数据
├── src/
│   ├── lib/
│   │   ├── prisma.ts    # Prisma 客户端
│   │   ├── types/       # 类型定义
│   │   ├── utils/       # 工具函数
│   │   └── server/      # 服务端逻辑
│   ├── routes/
│   │   ├── login/       # 登录页
│   │   ├── inventory/   # 入库/盘点
│   │   ├── batches/     # 批次管理
│   │   ├── logs/        # 台账记录
│   │   ├── wastage/     # 损耗统计
│   │   └── analytics/   # 预警分析
│   ├── app.css          # 全局样式
│   └── app.html         # HTML 模板
├── static/
├── package.json
├── tsconfig.json
├── svelte.config.js
├── vite.config.ts
├── tailwind.config.js
└── README.md
```

## 数据模型

1. **User** - 用户（角色权限）
2. **Material** - 原材料（基础信息）
3. **MaterialBatch** - 原材料批次（库存、有效期、状态）
4. **StockChangeLog** - 库存变更记录（台账）
5. **WastageLog** - 损耗记录（报损统计）

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 初始化数据库

```bash
# 生成 Prisma Client
npx prisma generate

# 推送数据库 schema
npx prisma db push

# 填充示例数据
npx prisma db seed
```

或者一键执行：
```bash
npm run db:setup
```

### 3. 启动开发服务器

```bash
npm run dev
```

访问：http://localhost:5173

> ⚠️ 重要提示：项目已配置 `"type": "module"` 以支持 ESM 模块，这是 SvelteKit 2.x 的要求。

### 4. 登录账号

系统预置了演示账号，无需登录即可体验完整功能：

- **管理员**: admin@cafe.com / admin123
- **仓储**: warehouse@cafe.com / warehouse123
- **员工**: staff@cafe.com / staff123

## 主要命令

```bash
npm run dev          # 开发模式
npm run build        # 构建生产版本
npm run preview      # 预览生产版本
npm run check        # 类型检查
npm run lint         # 代码检查
npm run format       # 代码格式化
npm run db:setup     # 数据库初始化（包含示例数据）
npx prisma studio    # 数据库可视化管理
```

## 核心业务逻辑

### 批次状态判断
- **正常**: 剩余天数 > 预警天数
- **即将过期**: 0 < 剩余天数 ≤ 预警天数
- **已过期**: 剩余天数 ≤ 0
- **已用完**: 当前数量 ≤ 0

### 补货建议算法
1. 计算近30天日均用量
2. 建议补货量 = max(安全库存×2 - 当前库存, 日均用量×14)
3. 保证至少满足14天用量

## 完成情况

### ✅ 已完成
1. 完整的 SvelteKit + TypeScript 项目架构
2. Prisma + SQLite 数据层实现
3. 五个核心业务模块（仪表盘、入库/盘点、批次管理、台账记录、损耗统计、预警分析）
4. 响应式布局与移动端适配
5. 多条件筛选与搜索功能
6. 批次状态高亮显示
7. 费用计算与异常提醒
8. 台账与成本明细追踪
9. 数据库种子数据（包含示例数据）
10. loading/empty/error 状态
11. 角色视图差异框架

### ⚠️ 简化点
1. 登录认证流程简化（当前直接访问，实际项目需实现完整的 Session 管理）
2. 表单提交交互简化（入库、报损等操作的表单可进一步完善）
3. 图表可视化未完整实现（已引入 Chart.js，可在各模块按需扩展）
4. 分页功能未实现（当前限制显示条数）

### 🔧 可扩展方向
1. 完整的用户认证与权限管理
2. 更多图表可视化（损耗趋势、库存周转率等）
3. 数据导出功能（Excel/PDF）
4. 消息通知（邮件/短信提醒）
5. 多仓库/多门店支持
6. 供应商管理与采购流程
7. 数据导入/批量操作
8. 操作日志与审计追踪

## 浏览器支持

- Chrome (推荐)
- Firefox
- Safari
- Edge

## License

MIT
