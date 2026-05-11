# 模具厂领料单据电子化与损耗监控系统

基于 React Router 7 Framework + TypeScript + Prisma + SQLite 的全栈应用。

## 技术栈

- **前端框架**: React Router 7 Framework (Vite)
- **语言**: TypeScript
- **ORM**: Prisma
- **数据库**: SQLite (本地)
- **样式**: Tailwind CSS
- **图表**: Recharts

## 功能特性

### 📦 库存管理
- 材料信息管理
- 安全库存阈值设置
- 库存预警监控
- 批量筛选和搜索

### 🔢 批次追踪
- 批次入库管理
- 批次状态追踪（在库、低库存、缺货、过期、冻结）
- 批次详情查看
- 批次高亮显示（低库存、即将过期等）

### 📋 领料单据
- 领料单创建、提交、审批、完成、取消流程
- 多材料多批次领料
- 库存自动扣减
- 单据状态流转追踪

### 📈 统计分析
- 材料类别库存分布
- 出入库趋势图表
- 损耗分析（盘点调整）
- **高级交互**: 图表联动 - 点击图表筛选对应数据

### 🔔 预警中心
- 库存不足预警
- 即将过期预警
- 高消耗预警
- 补货建议

### 👥 角色权限
- **管理员**: 完整权限
- **仓储人员**: 入库、盘点、审批权限
- **执行人员**: 领料申请权限

### 📱 移动端适配
- 响应式布局
- 底部导航栏（移动端）
- 适配各种屏幕尺寸

## 项目结构

```
auto16/
├── app/                          # 应用目录
│   ├── components/               # 组件
│   │   ├── Layout.tsx           # 布局组件（侧边栏、头部）
│   │   ├── State.tsx            # Loading/Empty/Error 状态组件
│   │   └── Toast.tsx            # Toast 提示组件
│   ├── lib/                     # 工具库
│   │   ├── prisma.ts            # Prisma 客户端
│   │   ├── auth.server.ts       # 认证和权限控制
│   │   └── config.ts            # 业务配置（状态映射、格式化等）
│   ├── routes/                  # 路由页面
│   │   ├── _index.tsx           # 工作台首页
│   │   ├── login.tsx            # 登录页面
│   │   ├── logout.ts            # 登出路由
│   │   ├── inventory.tsx        # 库存管理
│   │   ├── batches.tsx          # 批次追踪
│   │   ├── stock-changes.tsx    # 库存变更记录
│   │   ├── receipts.tsx         # 领料单据
│   │   ├── alerts.tsx           # 预警中心
│   │   └── analytics.tsx        # 统计分析（图表联动）
│   ├── root.tsx                 # 根布局
│   ├── entry.client.tsx         # 客户端入口
│   ├── entry.server.tsx         # 服务端入口
│   ├── routes.ts                # 路由配置
│   └── tailwind.css             # 全局样式
├── prisma/                       # Prisma 配置
│   ├── schema.prisma            # 数据库模型
│   ├── seed.ts                  # 示例数据脚本
│   └── dev.db                   # SQLite 数据库文件
├── .react-router/               # React Router 7 Framework 缓存
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
├── react-router.config.ts
└── README.md
```

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 初始化数据库

```bash
npx prisma migrate dev --name init
```

### 3. 生成示例数据

```bash
npm run db:seed
```

或者使用 tsx 直接运行：

```bash
npx tsx prisma/seed.ts
```

### 4. 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:5173/

## 预置账号

| 角色 | 用户名 | 密码 |
|------|--------|------|
| 管理员 | admin | admin123 |
| 仓储人员 | warehouse | warehouse123 |
| 执行人员 | operator | operator123 |

## 预置数据

- 8 种材料（钢材、铝合金、铜材、塑料、模具配件、刀具、润滑油、其他）
- 9 个批次（含各种状态）
- 5 张领料单据
- 6 条预警信息

## 数据库模型

### User（用户）
- 角色权限管理
- 关联领料单据和库存变更

### Material（材料）
- 材料基础信息
- 类别、单位、单价
- 安全库存、最大库存阈值
- 替代材料关联

### Batch（批次）
- 批次入库信息
- 批次状态管理
- 供应商、库位、过期日期

### Stock（库存）
- 实时库存汇总
- 可用库存、预留库存
- 关联材料

### Receipt（领料单据）
- 领料单信息
- 状态流转（草稿 → 已提交 → 已批准 → 已完成 / 已拒绝）
- 部门、机器编号、用途

### ReceiptItem（领料明细）
- 单据明细项
- 关联材料和批次
- 请求数量、实际数量

### StockChange（库存变更）
- 库存变更记录
- 变更类型（入库、出库、调整、转移、退货）
- 变更前后数量
- 操作人、备注

### Alert（预警）
- 预警信息
- 预警级别（严重、警告、信息）
- 预警类型
- 是否已读、是否解决
- 关联材料和批次

## 主要交互

### 批次高亮
- 低库存批次：黄色高亮
- 缺货批次：红色高亮
- 即将过期批次：橙色高亮

### 图表联动（统计分析页面）
- 点击条形图或饼图的类别
- 自动筛选显示对应类别的详细材料
- 实时联动展示

### 批量筛选
- 多条件组合筛选
- 支持按状态、类别、日期范围等筛选

## 开发命令

```bash
npm run dev          # 启动开发服务器
npm run build        # 构建生产版本
npm run start        # 启动生产服务器
npm run typecheck    # TypeScript 类型检查
npm run db:init      # 初始化数据库迁移
npm run db:seed      # 生成示例数据
npm run db:studio    # 打开 Prisma Studio
```

## 已知问题与简化点

1. **类型定义**: 部分 actionData 的类型定义较为宽松，使用了 `any` 或隐式类型
2. **用户认证**: 简单的用户名密码验证，生产环境建议使用更安全的认证方式
3. **密码存储**: 密码以明文存储（演示用途），生产环境建议使用 bcrypt 等加密方式
4. **文件上传**: 未实现文件上传功能（如单据附件）
5. **导出功能**: 未实现报表导出功能
6. **分页**: 大数据量时建议添加分页支持

## 浏览器兼容性

- Chrome/Edge (推荐)
- Firefox
- Safari

## 许可证

MIT
