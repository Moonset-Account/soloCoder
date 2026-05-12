# 小型印刷厂拼版费计算与成品率分析系统

基于 SolidStart + TypeScript + Prisma + SQLite 的全栈印刷厂管理系统。

## ✨ 功能特性

### 账务管理（A 页面）
- 费用记录管理：录入、编辑、删除费用记录
- 账务流水管理：应收应付账款记录
- **批量审核/核销**：支持多选批量操作
- 类型筛选：收入/支出分类
- 状态筛选：待确认/已确认
- 实时统计面板：总收入、总支出、净利润、待确认数量

### 经营统计（B 页面）
- 财务统计：按日期范围筛选统计
- 订单统计：总订单数、待处理/进行中/已完成
- 生产统计：投入/产出数量、成品率分析
- 费用分类统计：各分类收入支出对比
- **异常提醒**：自动检测成品率过低、费用待审核、账务待核销等问题

### 订单管理
- 订单录入与状态流转
- 产品规格、纸张类型、彩色模式管理
- 按状态和类型筛选
- 高密度表格展示

### 客户管理
- 客户信息 CRUD
- 关联订单和费用统计
- 搜索功能

## 🛠 技术栈

- **前端框架**: SolidStart (SolidJS SSR)
- **类型系统**: TypeScript
- **ORM**: Prisma
- **数据库**: SQLite
- **样式**: Tailwind CSS
- **UI 组件**: 自定义组件库

## 🚀 快速开始

### 环境要求
- Node.js >= 20
- npm

### 安装依赖
```bash
npm install
```

### 初始化数据库
```bash
# 执行数据库迁移
npx prisma migrate dev

# 生成 Prisma Client
npx prisma generate

# 填充示例数据
npx tsx prisma/seed.ts
```

### 启动开发服务器
```bash
npm run dev
```

访问 http://localhost:3000 即可使用系统。

## 📁 项目结构

```
├── prisma/
│   ├── schema.prisma    # 数据库模型定义
│   ├── seed.ts          # 示例数据脚本
│   └── migrations/      # 迁移记录
├── src/
│   ├── components/
│   │   ├── layout/      # 布局组件
│   │   └── ui/          # UI 基础组件
│   ├── routes/
│   │   ├── api/         # API 路由
│   │   ├── index.tsx    # 账务管理页面
│   │   ├── statistics.tsx # 经营统计页面
│   │   ├── orders.tsx   # 订单管理页面
│   │   └── customers.tsx # 客户管理页面
│   └── lib/             # 工具库
├── package.json
└── README.md
```

## 📊 数据库模型

### 核心数据表
- **Customer** - 客户信息
- **Order** - 订单信息
- **Imposition** - 拼版记录
- **Production** - 生产记录与成品率
- **Expense** - 费用记录
- **Account** - 账务流水
- **Reconciliation** - 对账记录

## 🎯 高级交互功能

### 高密度表格
- 支持多选行操作
- 列排序功能
- Loading 状态展示
- Empty 状态提示
- 行点击事件

### 批量操作
- 批量费用审核
- 批量账务核销
- 操作确认提示

### 统计联动
- 日期范围筛选
- 实时数据更新
- 多维度统计展示

### 状态管理
- Loading / Empty / Error 三种状态
- 表单校验提示
- 异常捕获与反馈

## 📝 项目亮点

1. **完整业务闭环**：从订单录入 -> 生产拼版 -> 成品率计算 -> 费用核算 -> 账务核销
2. **响应式设计**：适配桌面端和移动端
3. **类型安全**：全链路 TypeScript 类型检查
4. **高性能**：SolidJS 细粒度响应式更新
5. **可扩展架构**：模块化设计，便于功能扩展

## 🔧 常用命令

```bash
# 开发模式
npm run dev

# 构建生产版本
npm run build

# 启动生产服务
npm run start

# 数据库迁移
npx prisma migrate dev

# 数据库可视化
npx prisma studio

# 重新生成种子数据
npx tsx prisma/seed.ts
```

## 📄 许可证

MIT
