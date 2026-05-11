# 图文快印店订单排产与取货通知工具

一个基于 SolidStart + TypeScript + Prisma + SQLite 的图文快印店全栈管理系统。

## 📋 功能特性

### 核心功能
- **订单排产管理**：订单状态管理、工序进度追踪、任务分配、生产负载监控
- **取货通知管理**：取货码生成、通知发送、回执确认、历史记录查询
- **权限管理**：区分管理员与普通执行者视图
- **批量操作**：支持任务批量更新状态、批量分配
- **操作日志**：完整的操作记录追踪

### 技术栈
- **框架**: SolidStart (基于 SolidJS)
- **语言**: TypeScript
- **ORM**: Prisma
- **数据库**: SQLite
- **样式**: Tailwind CSS

## 🚀 快速开始

### 前置要求
- Node.js >= 18.0.0
- npm 或 pnpm

### 安装步骤

1. 安装依赖
```bash
npm install
```

2. 初始化数据库并生成示例数据
```bash
# 生成 Prisma Client
npm run prisma:generate

# 推送数据库结构
npm run db:push

# 填充示例数据
npm run db:seed
```

3. 启动开发服务器
```bash
npm run dev
```

4. 打开浏览器访问 `http://localhost:3000`

## 👤 测试账号

| 角色 | 邮箱 | 权限 |
|------|------|------|
| 管理员 | admin@printshop.com | 全部功能、员工管理、批量操作 |
| 设计员 | worker1@printshop.com | 设计工序操作 |
| 印刷员 | worker2@printshop.com | 印刷工序操作 |
| 后工 | worker3@printshop.com | 裁切、装订、包装操作 |

## 📁 项目结构

```
auto13/
├── prisma/
│   ├── schema.prisma          # 数据库模型定义
│   └── seed.ts                # 示例数据脚本
├── src/
│   ├── components/            # 组件目录
│   │   ├── OrderDrawer.tsx    # 订单详情抽屉组件
│   │   └── Toast.tsx          # 提示消息组件
│   ├── routes/                # 页面路由
│   │   ├── index.tsx          # 首页
│   │   ├── login.tsx          # 登录页
│   │   ├── scheduling.tsx     # 订单排产管理页
│   │   └── pickup.tsx         # 取货通知管理页
│   ├── server/                # 服务端代码
│   │   ├── api/               # API 函数
│   │   │   ├── login.ts       # 登录认证
│   │   │   ├── orders.ts      # 订单相关
│   │   │   ├── tasks.ts       # 任务相关
│   │   │   └── pickup.ts      # 取货相关
│   │   ├── db.ts              # 数据库连接
│   │   └── session.ts         # 会话管理
│   ├── styles/
│   │   └── global.css         # 全局样式
│   ├── entry-client.tsx       # 客户端入口
│   └── entry-server.tsx       # 服务端入口
├── .env                       # 环境变量
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## 📊 数据模型

### 核心实体
- **User**: 用户（管理员/执行员）
- **Customer**: 客户
- **Order**: 订单
- **Task**: 工序任务
- **PickupInfo**: 取货信息
- **Notification**: 通知消息
- **ProcessLog**: 操作日志

### 工序类型（ProcessType）
- DESIGN: 设计
- PRINTING: 印刷
- CUTTING: 裁切
- BINDING: 装订
- PACKAGING: 包装
- QC: 质检

### 订单状态（OrderStatus）
- PENDING: 待处理
- IN_PRODUCTION: 生产中
- READY: 待取货
- DELIVERED: 已交付
- COMPLETED: 已完成
- CANCELLED: 已取消

## ✅ 已完成项

### 核心功能
1. ✅ 用户登录与权限管理
2. ✅ 订单排产管理页面
   - 订单列表展示与筛选
   - 工序状态实时追踪
   - 任务分配与状态更新
   - 员工生产负载监控
   - 详情抽屉查看
3. ✅ 取货通知管理页面
   - 取货通知发送
   - 取货码自动生成
   - 回执确认功能
   - 历史记录查询
4. ✅ 高级交互
   - 任务多选
   - 批量状态流转
   - 批量任务分配
5. ✅ 响应式设计（桌面端/移动端适配）
6. ✅ 操作反馈（Toast 提示、加载状态、空状态）
7. ✅ 完整的示例数据

## 📝 简化项

1. **登录验证简化**：当前只验证邮箱存在，无密码系统（演示用途）
2. **通知发送简化**：取货通知只记录在数据库，未集成短信/邮件服务
3. **支付功能省略**：不包含支付模块
4. **消息推送简化**：无实时 WebSocket 推送

## ⏭️ 未完成项

1. 订单创建/编辑功能
2. 客户管理功能
3. 员工排班管理
4. 数据导出功能
5. 图表统计看板
6. 消息中心（站内信）

## 🚧 已知限制

1. **SolidStart 兼容性**：某些高级 API 在不同版本可能有差异
2. **移动端体验**：批量操作在小屏幕上操作不够便捷
3. **性能优化**：未实现分页，订单量较大时可能卡顿
4. **安全限制**：无 CSRF 防护、无 XSS 过滤（演示用途）

## 🧪 验证过的功能

### 已测试并验证：
1. ✅ 用户登录/登出
2. ✅ 订单列表筛选与排序
3. ✅ 工序任务开始/完成操作
4. ✅ 任务分配功能
5. ✅ 批量状态更新
6. ✅ 批量任务分配
7. ✅ 订单详情抽屉
8. ✅ 取货通知发送
9. ✅ 取货确认流程
10. ✅ 历史记录查询
11. ✅ 管理员/执行者视图区分
12. ✅ 响应式布局适配

## 📝 常用命令

```bash
# 开发模式
npm run dev

# 构建生产版本
npm run build

# 启动生产服务器
npm run start

# 数据库操作
npm run db:push        # 推送 schema 到数据库
npm run db:seed        # 填充示例数据
npm run db:studio      # 打开 Prisma Studio
npm run prisma:generate # 生成 Prisma Client
```

## 📄 许可证

MIT License
