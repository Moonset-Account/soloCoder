# 外贸样品寄送追踪系统

一个基于 Nuxt 3 + TypeScript + SQLite 的外贸样品寄送追踪全栈工具。

## ✨ 功能特性

### 核心功能模块

**1. 样品登记与发件处理**
- 📝 样品信息登记（编号、名称、客户、国家、类别、数量、重量、申报价值等）
- 🚚 物流信息创建（快递单号、收发地址、收件人信息、预计送达日期）
- 📍 物流节点时间线（揽收、中转、清关、派送、签收、异常）
- 🔄 批量发货操作（选中多个待发货样品，一键批量标记发货）

**2. 签收反馈与历史回溯**
- ✅ 签收登记（签收人、签收日期、样品状态、反馈备注）
- 🔍 异常审核（样品破损/丢失时自动进入审核流程）
- ⚠️ 超时提醒（超过预计送达日期的样品自动标记）
- 📜 历史记录时间线（完整的样品流转轨迹追踪）

**3. 用户角色管理**
- 👑 管理员：完整权限，可查看和管理所有样品
- 👤 执行者：负责样品登记和物流操作

### 技术特性

- **纯本地数据库**：使用 SQLite，无需额外服务
- **TypeScript 全栈**：前后端统一类型定义
- **响应式设计**：完整的移动端适配
- **完整的状态管理**：Loading、Empty、Error 状态
- **表单校验**：完善的前端和后端校验
- **操作反馈**：Toast 通知、操作成功/失败提示

## 🏗️ 技术栈

| 技术 | 版本 | 说明 |
|------|------|------|
| Nuxt | 4.4.4 | 全栈框架 |
| Vue | 3.5.33 | 前端框架 |
| TypeScript | - | 类型安全 |
| better-sqlite3 | - | 本地 SQLite 数据库 |

## 📁 项目结构

```
auto11/
├── assets/
│   └── css/
│       └── main.css          # 全局样式
├── components/
│   ├── CreateFeedbackModal.vue    # 签收反馈模态框
│   ├── CreateSampleModal.vue      # 样品创建模态框
│   ├── CreateShipmentModal.vue    # 物流创建模态框
│   ├── LogisticsTimeline.vue      # 物流时间线组件
│   ├── ReviewModal.vue            # 审核处理模态框
│   ├── SampleDetailDrawer.vue     # 样品详情抽屉
│   ├── StatusBadge.vue            # 状态徽章组件
│   └── ToastContainer.vue         # Toast 通知容器
├── composables/
│   ├── useAuth.ts            # 认证状态管理
│   └── useNotification.ts    # 通知状态管理
├── data/                     # SQLite 数据库文件目录（运行时生成）
├── layouts/
│   └── default.vue           # 主布局（侧边栏 + 顶部导航）
├── middleware/
│   └── auth.ts               # 认证路由中间件
├── pages/
│   ├── index.vue             # 仪表板首页
│   ├── login.vue             # 登录页面
│   ├── shipment/
│   │   └── index.vue         # 发件处理页面
│   ├── feedback/
│   │   └── index.vue         # 签收反馈页面
│   └── history/
│       └── index.vue         # 历史回溯页面
├── server/
│   ├── api/
│   │   ├── samples/
│   │   │   ├── index.get.ts      # 获取样品列表
│   │   │   ├── index.post.ts     # 创建样品
│   │   │   ├── [id].get.ts       # 获取样品详情
│   │   │   └── batch.post.ts     # 批量操作
│   │   ├── shipments/
│   │   │   ├── index.post.ts     # 创建物流记录
│   │   │   └── [id]/
│   │   │       └── nodes.post.ts # 添加物流节点
│   │   ├── feedbacks/
│   │   │   ├── index.post.ts     # 创建签收反馈
│   │   │   └── [id]/
│   │   │       └── review.post.ts # 审核处理
│   │   ├── notifications/
│   │   │   └── index.get.ts      # 获取通知列表
│   │   └── stats/
│   │       └── index.get.ts      # 获取统计数据
│   ├── plugins/
│   │   └── init.ts               # 服务器初始化插件
│   └── utils/
│       └── database.ts           # 数据库连接和初始化
├── types/
│   └── index.ts              # 全局类型定义
├── utils/
│   ├── constants.ts          # 常量定义（状态、优先级等）
│   └── helpers.ts            # 工具函数
├── app/
│   └── app.vue               # 应用入口
├── nuxt.config.ts            # Nuxt 配置
├── tsconfig.json             # TypeScript 配置
└── package.json              # 依赖配置
```

## 🚀 快速开始

### 环境要求

- Node.js >= 18
- npm >= 9

### 安装依赖

```bash
npm install
```

### 开发模式

```bash
npm run dev
```

应用将在 http://localhost:3000 启动

### 生产构建

```bash
npm run build
npm run preview
```

## 👤 测试账号

系统预置了 3 个测试用户：

| 用户名 | 密码 | 角色 | 说明 |
|--------|------|------|------|
| admin | admin123 | 管理员 | 完整权限 |
| executor | user123 | 执行者 | 样品登记和物流操作 |
| executor2 | user123 | 执行者 | 样品登记和物流操作 |

## 📦 示例数据

系统启动时会自动初始化示例数据，包括：

1. **精密仪器样章 (SMP-2026-001)** - 已完成，发往德国
2. **纺织品面料样品 (SMP-2026-002)** - 运输中，发往意大利
3. **电子产品样机 (SMP-2026-003)** - 待发货，发往美国
4. **金属模具样章 (SMP-2026-004)** - 待审核，发往日本（签收有异常）

## 🔄 状态流转

```
待发货 (pending)
    ↓
已发货 (shipped)
    ↓
运输中 (in_transit)
    ↓
已送达 (delivered)
    ↓
┌───────────────┐
│ 完好 → 已完成 │  completed
├───────────────┤
│ 异常 → 待审核 │  review
└───────────────┘
    ↓
┌─────────────────┐
│ 审核通过 → 完成 │  completed
├─────────────────┤
│ 审核驳回 → 退回 │  returned
└─────────────────┘
```

## 🎯 高级交互

### 批量发货

在「发件处理」页面：
1. 勾选多个「待发货」状态的样品
2. 点击「批量标记发货」按钮
3. 系统自动更新所有选中样品的状态，并记录历史

### 物流时间线

每个物流记录都有可视化的时间线：
- 📦 已揽收
- 🚚 运输中
- 🛃 清关
- 🏃 派送中
- ✅ 已签收
- ⚠️ 异常

## 📱 移动端适配

应用完全支持移动端：
- 侧边栏变为抽屉式导航
- 表格支持水平滚动
- 过滤器垂直排列
- 卡片式布局优化

## ⚠️ 已知限制

1. **登录模拟**：当前登录为前端模拟，未连接后端用户认证
2. **实时通知**：超时提醒需要手动刷新页面查看
3. **文件上传**：不支持样品图片或文档上传
4. **物流追踪**：物流节点需要手动添加，未对接快递公司 API
5. **权限控制**：页面级权限已实现，但部分操作按钮权限未完全细化

## 🔍 故障排查

### 数据库问题

如果数据库初始化失败：
1. 删除 `data/` 目录
2. 重新运行 `npm run dev`

### 依赖安装问题

如果安装 better-sqlite3 失败：
```bash
# macOS 需要安装 Xcode Command Line Tools
xcode-select --install
```

## 📝 开发说明

### 添加新 API

在 `server/api/` 目录下创建对应文件，Nuxt 会自动注册为路由。

### 添加新组件

在 `components/` 目录下创建，可在页面中直接使用，无需手动导入。

### 数据库表结构

| 表名 | 说明 |
|------|------|
| users | 用户表 |
| samples | 样品表 |
| shipments | 物流记录表 |
| logistics_nodes | 物流节点表 |
| feedbacks | 签收反馈表 |
| sample_history | 样品历史记录表 |
| task_queue | 任务队列表 |
| notifications | 通知表 |

## 📄 许可证

MIT License
