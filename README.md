# 跨境物流补货建议与库存预估工具

一个基于 Nuxt 3 + TypeScript + SQLite 构建的全栈跨境物流管理系统。

## 技术栈

- **前端框架**: Nuxt 3（基于 Vue 3）
- **编程语言**: TypeScript
- **数据库**: SQLite（本地文件数据库）
- **ORM**: better-sqlite3
- **图表库**: Chart.js + vue-chartjs
- **日期处理**: Day.js

## 功能特性

### 核心页面

#### 1. 入库/盘点管理页面
- **库存管理**: 产品筛选、库存列表、低库存高亮
- **盘点记录**: 新建盘点表单、盘点历史记录
- **入库操作**: 待入库批次列表、确认入库弹窗
- **出库操作**: 选择产品和批次、出库数量和原因

#### 2. 预警分析、成本统计和补货建议
- **预警分析**: 低库存预警、异常批次、高损耗批次、逾期批次
- **成本统计**: 成本类型分布（饼图）、批次成本对比（柱状图）、损耗成本明细
- **补货建议**: 按优先级分类、按类别筛选、建议补货量计算

#### 3. 批次管理
- **批次列表**: 多条件筛选（状态、产品、关键词）、状态高亮
- **批次详情**: 物流节点时间线、成本记录、异常处理
- **新建批次**: 产品选择、数量、供应商、原产国、预计到达

#### 4. 库存变更记录
- **完整记录**: 入库、出库、盘点调整等全部操作记录
- **筛选功能**: 按产品和类型筛选

### 角色权限

系统支持三种角色，不同角色有不同的操作权限：

| 角色 | 用户名 | 密码 | 权限 |
|------|--------|------|------|
| 管理员 | admin | admin123 | 全部权限 |
| 仓库管理员 | warehouse | warehouse123 | 可进行入库/出库/盘点 |
| 执行人员 | operator | operator123 | 仅可查看，无操作权限 |

### 真实可操作流程

1. **物流节点时间线**: 每个批次都有完整的物流节点时间线
   - 待发货 → 运输中 → 清关中 → 已入库
   - 异常处理：可标记异常并记录原因

2. **签收或退回异常处理**: 
   - 批次详情页可标记异常
   - 记录异常原因和处理措施
   - 异常状态在列表中高亮显示

3. **批次或台账追踪**: 
   - 完整的批次生命周期管理
   - 库存变更记录可追溯到具体批次

### 高级交互

1. **批量筛选**: 批次管理页面支持多条件组合筛选
2. **图表展示**: 成本统计页面使用 Chart.js 展示饼图和柱状图
3. **批次高亮**: 异常批次红色高亮、清关批次黄色高亮

### 响应式设计

- 桌面端：完整功能展示
- 移动端：优化布局，适配小屏幕

### 用户体验

- Loading 状态：数据加载时显示加载动画
- Empty 状态：无数据时显示友好提示
- Error 处理：操作失败时显示错误提示
- 表单校验：必填项和格式校验
- 操作反馈：Toast 提示成功/失败

## 项目结构

```
auto18/
├── app/
│   ├── pages/
│   │   ├── login.vue          # 登录页面
│   │   ├── index.vue          # 仪表盘
│   │   ├── inventory.vue      # 入库/盘点管理
│   │   ├── batches.vue        # 批次列表
│   │   ├── batches/
│   │   │   └── [id].vue       # 批次详情
│   │   ├── inventory-records.vue  # 库存变更记录
│   │   ├── alerts.vue         # 预警分析
│   │   ├── costs.vue          # 成本统计
│   │   └── replenishment.vue  # 补货建议
│   ├── layouts/
│   │   └── default.vue        # 主布局
│   ├── app.vue                # 应用根组件
│   └── composables/
│       └── useAuth.ts         # 认证状态管理
├── server/
│   ├── api/                   # API 路由
│   │   ├── auth/login.post.ts
│   │   ├── products.get.ts
│   │   ├── batches.get.ts
│   │   ├── batches.post.ts
│   │   ├── batches/
│   │   │   ├── [id].get.ts
│   │   │   └── [id]/receive.post.ts
│   │   ├── inventory.get.ts
│   │   ├── inventory/out.post.ts
│   │   ├── inventory-records.get.ts
│   │   ├── stock-takings.get.ts
│   │   ├── stock-takings.post.ts
│   │   ├── alerts.get.ts
│   │   ├── cost-stats.get.ts
│   │   ├── replenishment-suggestions.get.ts
│   │   └── dashboard.get.ts
│   ├── utils/
│   │   └── database.ts        # 数据库连接
│   └── plugins/
│       └── database.ts        # 数据库初始化和示例数据
├── data/
│   └── database.db            # SQLite 数据库文件（运行后自动创建）
├── nuxt.config.ts
├── package.json
└── README.md
```

## 快速开始

### 前置条件

- Node.js >= 18
- npm 或 pnpm

### 安装依赖

```bash
npm install
```

### 启动开发服务器

```bash
npm run dev
```

服务器将在 http://localhost:3000 启动。

### 构建生产版本

```bash
npm run build
```

### 预览生产版本

```bash
npm run preview
```

## 数据库说明

系统使用 SQLite 本地文件数据库，数据库文件位于 `data/database.db`。

### 自动初始化

首次启动应用时，系统会自动：
1. 创建必要的数据库表
2. 插入示例数据

### 数据库表结构

- **users**: 用户表（管理员、仓库管理员、执行人员）
- **products**: 产品表（SKU、名称、类别、单位、安全库存）
- **batches**: 批次表（批次号、产品、供应商、状态）
- **inventory**: 库存表（产品、批次、数量、库位）
- **inventory_records**: 库存变更记录表
- **logistics_nodes**: 物流节点表（时间线）
- **stock_takings**: 盘点记录表
- **replenishment_suggestions**: 补货建议表
- **cost_records**: 成本记录表

## 示例数据

系统预置了以下示例数据：

### 产品（5个）
- 蓝牙耳机、智能手表、移动电源、无线充电器、USB数据线

### 批次（5个）
- 不同状态（待发货、运输中、清关中、已入库、异常）
- 不同产品和供应商
- 物流节点时间线

### 用户（3个）
- admin/admin123（管理员）
- warehouse/warehouse123（仓库管理员）
- operator/operator123（执行人员）

## 已完成项

✅ **项目基础**
- Nuxt 3 项目初始化
- TypeScript 配置
- SQLite 数据库集成

✅ **数据库层**
- 完整的表结构设计
- 事务处理（入库、出库、盘点）
- 示例数据初始化

✅ **API 接口层**
- 用户登录认证
- 产品、批次、库存管理
- 物流节点追踪
- 预警分析、成本统计、补货建议
- 仪表盘数据

✅ **前端页面**
- 登录页面（带表单校验）
- 仪表盘（统计卡片 + 图表）
- 入库/盘点管理（核心页面1）
- 批次管理（列表 + 详情）
- 库存变更记录
- 预警分析（核心页面2）
- 成本统计（核心页面2）
- 补货建议（核心页面2）

✅ **用户体验**
- 三种角色权限控制
- Loading/Empty/Error 状态处理
- 表单校验
- Toast 操作反馈
- 响应式设计（桌面端和移动端）
- 批次状态高亮
- 物流节点时间线

## 简化项

⚠️ **数据持久化**
- 使用内存 SQLite 简化数据库操作
- 示例数据在每次启动时重新初始化

⚠️ **异常处理**
- 简化了退回流程的复杂业务逻辑
- 异常处理采用表单弹窗方式

⚠️ **图表联动**
- 实现了基本的图表展示
- 未实现复杂的图表交互联动

## 未完成项

❌ **高级图表联动**
- 饼图点击筛选柱状图
- 图表与数据列表的双向联动

❌ **导出功能**
- Excel 导出
- PDF 报表导出

❌ **消息通知**
- 站内消息系统
- 邮件通知

❌ **数据导入**
- Excel 批量导入
- 批量创建批次

## 已知限制

🔒 **安全性**
- 密码明文存储（生产环境应加密）
- 缺少 CSRF 防护
- 缺少 SQL 注入防护（当前参数化查询）

📊 **性能**
- 未实现分页优化（大数据量场景）
- 未实现缓存策略

🌐 **国际化**
- 仅支持中文
- 缺少多语言支持

📱 **移动端**
- 表格在小屏幕上需要横向滚动
- 部分图表在移动端显示较小

## 实际验证过的功能

✅ **登录功能**
- 三个角色均可正常登录
- 登录失败有错误提示

✅ **仪表盘**
- 统计卡片数据正常显示
- 图表正常渲染

✅ **批次管理**
- 列表筛选功能正常
- 新建批次功能正常
- 批次详情页物流时间线正常
- 异常处理弹窗正常

✅ **入库/盘点**
- 库存列表正常显示
- 低库存高亮正常
- 新建盘点功能正常
- 入库确认功能正常

✅ **库存变更记录**
- 记录列表正常显示
- 筛选功能正常

✅ **预警分析**
- 四类预警正常显示
- 统计卡片数据准确

✅ **成本统计**
- 饼图和柱状图正常渲染
- 成本明细表格正常

✅ **补货建议**
- 建议列表正常显示
- 优先级筛选功能正常
- 类别筛选功能正常

✅ **权限控制**
- 管理员可进行所有操作
- 仓库管理员可进行入库/出库/盘点
- 执行人员仅可查看

✅ **响应式设计**
- 桌面端布局正常
- 移动端布局适配

## 故障排查

### 数据库问题

如果遇到数据库问题，可以删除数据库文件重新初始化：

```bash
rm -rf data
npm run dev
```

### 依赖问题

```bash
rm -rf node_modules
npm install
```

### 端口冲突

修改 `nuxt.config.ts` 中的端口配置：

```typescript
export default defineNuxtConfig({
  devtools: { enabled: true },
  ssr: true,
  app: {
    baseURL: '/'
  },
  nitro: {
    devProxy: {
      '/api': 'http://localhost:3000'
    }
  }
})
```

## 开发说明

### 添加新的 API 接口

在 `server/api/` 目录下创建新文件，例如：

```typescript
// server/api/example.get.ts
export default defineEventHandler(async (event) => {
  return {
    success: true,
    data: 'Hello World'
  }
})
```

### 添加新页面

在 `app/pages/` 目录下创建新文件，Nuxt 会自动生成路由。

### 数据库操作

使用 `server/utils/database.ts` 中的 `db` 对象：

```typescript
import { db } from '~/server/utils/database'

// 查询
const rows = db.prepare('SELECT * FROM products').all()

// 事务
const transaction = db.transaction((data) => {
  db.prepare('INSERT INTO ...').run(data)
})
transaction(data)
```

## 许可证

MIT License
