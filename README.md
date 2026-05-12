# 网贷催收律所法务函批量自动化打印系统

基于 SvelteKit + TypeScript + Prisma + SQLite 构建的全栈应用。

## 功能特性

### 📊 批量导入/清洗/校对处理
- **双栏对照**：原始数据与当前数据并排比对
- **批量编辑**：支持多选批量更新状态
- **键盘快捷键**：Ctrl+A 全选，Ctrl+S 保存，Esc 取消
- **搜索过滤**：按债务人、编号、状态快速筛选
- **批次管理**：按导入批次分组管理

### 🔍 异常明细与处理
- **异常归因**：对异常数据进行原因分析
- **状态追踪**：待处理 → 处理中 → 已解决 / 已忽略
- **解决方案记录**：记录每个异常的处理方案
- **关联法务函**：异常数据与具体函件关联

### 📝 审计日志
- **操作记录**：完整记录所有用户操作
- **变更追溯**：新旧值对比，清晰展示数据变更
- **操作人信息**：记录执行操作的用户和 IP

### 👥 角色视图
- **管理员**：完整系统访问权限
- **处理人员**：数据清洗和异常处理
- **审核人员**：内容审核和状态更新

## 技术栈

- **前端框架**：SvelteKit 2.x
- **语言**：TypeScript 5.x
- **ORM**：Prisma 5.x
- **数据库**：SQLite （嵌入式，无需单独安装）
- **样式**：原生 CSS（响应式设计）

## 快速开始

### 安装依赖

```bash
npm install
```

### 数据库初始化

项目已预置数据库和示例数据。如需重新初始化：

```bash
# 生成 Prisma Client
npm run prisma:generate

# 推送 Schema 到数据库
npx prisma db push

# 填充示例数据（可选）
npm run prisma:seed
```

### 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:5173 即可使用系统。

## 项目结构

```
├── src/
│   ├── routes/
│   │   ├── +page.svelte          # 首页 - 批量处理
│   │   ├── exceptions/
│   │   │   └── +page.svelte      # 异常管理页面
│   │   ├── audit/
│   │   │   └── +page.svelte      # 审计日志页面
│   │   └── api/                   # API 端点
│   │       ├── batches/
│   │       ├── exceptions/
│   │       ├── letters/
│   │       └── audit-logs/
│   ├── lib/
│   │   └── prisma.ts              # Prisma 客户端实例
│   ├── app.html                   # HTML 模板
│   └── app.css                    # 全局样式
├── prisma/
│   ├── schema.prisma              # 数据库 Schema
│   ├── seed.ts                    # 数据种子脚本
│   └── dev.db                     # SQLite 数据库文件
├── package.json
└── README.md
```

## 核心数据模型

### ImportBatch（导入批次）
- 记录每次文件导入的批次信息
- 包含文件名、总条数、有效数、错误数、状态等

### LegalLetter（法务函）
- 法务函核心数据
- 包含债务人信息、金额、合同号、律所、律师、状态等
- 记录原始数据，支持比对和追溯

### Exception（异常记录）
- 数据质量问题记录
- 包含异常类型、字段、描述、归因、解决方案
- 关联对应的法务函和批次

### AuditLog（审计日志）
- 操作记录
- 包含操作类型、实体类型、新旧值、操作人、IP 等

### User（用户）
- 系统用户
- 支持三种角色：ADMIN / PROCESSOR / REVIEWER

## 键盘快捷键

| 快捷键 | 功能 |
|--------|------|
| `Ctrl + A` | 全选列表项 |
| `Ctrl + S` | 保存当前编辑 |
| `Esc` | 取消编辑 |

## 预置数据

系统预置了以下示例数据：

### 用户
- 系统管理员（admin@lawfirm.com）
- 处理员张三（processor@lawfirm.com）
- 审核员李四（reviewer@lawfirm.com）

### 示例数据
- 1 个导入批次（BATCH-2024-001）
- 5 条法务函记录
- 3 条异常记录（身份证缺失、地址缺失、格式错误）
- 多条审计日志

## 常用命令

| 命令 | 说明 |
|------|------|
| `npm run dev` | 启动开发服务器 |
| `npm run build` | 构建生产版本 |
| `npm run preview` | 预览生产构建 |
| `npm run prisma:studio` | 启动 Prisma Studio 查看数据库 |
| `npm run check` | 类型检查 |
| `npm run lint` | 代码检查 |

## 注意事项

1. **SQLite 数据库**：数据库文件位于 `prisma/dev.db`，可直接备份和恢复
2. **数据安全**：生产环境建议使用 PostgreSQL 或 MySQL
3. **认证**：当前版本使用模拟用户，生产环境需接入真实认证系统
4. **文件导入**：前端已预留导入按钮，需根据实际文件格式（Excel/CSV）实现解析逻辑

## 简化说明

为了演示目的，本项目进行了以下简化：
- 用户认证：使用模拟用户，未实现真实登录
- 文件上传：仅前端 UI，未实现后端解析逻辑
- 打印功能：需根据实际打印机接口实现
- 权限控制：仅前端视图区分，后端未加权限校验

## 许可证

MIT
