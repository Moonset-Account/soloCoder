# 学生宿舍违规电器电流指纹监测平台

基于 TanStack Start + TypeScript + Drizzle ORM + SQLite 的全栈宿舍用电安全监测系统。

## 功能特性

### 核心页面

1. **实时监测页面**
   - 电流记录数据录入
   - 异常检测与标记
   - 多维度筛选（时间范围、楼栋、状态）
   - 异常状态流转（待处理 → 已确认 → 已解决 / 误报）

2. **趋势分析页面**
   - 多类型图表联动（趋势图、柱状图、饼图）
   - 时间范围切换分析
   - 告警处理工作流
   - 告警记录复盘

### 高级交互

- **图表联动**：三种图表类型（趋势图、楼栋分布图、告警严重程度分布图）无缝切换
- **时间范围切换**：支持最近 1 小时、6 小时、24 小时、7 天、30 天数据筛选
- **告警确认流程**：待处理 → 已确认 → 已解决 / 已忽略 完整工作流

### 技术特性

- 响应式设计，支持桌面端和移动端
- Loading 状态和空状态处理
- 表单校验与操作反馈
- 本地 SQLite 数据库，开箱即用
- 内置示例数据，一键初始化

## 技术栈

- **框架**: TanStack Start (基于 Vite)
- **语言**: TypeScript
- **数据库**: SQLite + Drizzle ORM
- **样式**: Tailwind CSS
- **图表**: Recharts
- **图标**: Lucide React
- **工具**: clsx, tailwind-merge, zod

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 数据库初始化

一键生成数据库表结构并插入示例数据：

```bash
npm run db:setup
```

或分步执行：

```bash
# 生成 migration
npm run db:generate

# 执行 migration
npm run db:migrate

# 插入示例数据
npm run db:seed
```

### 3. 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:3000 即可查看应用。

## 项目结构

```
.
├── app/
│   ├── db/
│   │   ├── schema.ts      # 数据库表结构定义
│   │   ├── index.ts       # 数据库连接配置
│   │   └── seed.ts        # 示例数据脚本
│   ├── lib/
│   │   ├── utils.ts       # 工具函数
│   │   └── constants.ts   # 常量配置
│   ├── routes/
│   │   ├── __root.tsx     # 根布局
│   │   ├── index.lazy.tsx # 实时监测页面
│   │   ├── analysis.lazy.tsx # 趋势分析页面
│   │   ├── api.*.ts       # API 路由
│   │   └── routeTree.gen.ts  # 自动生成的路由树
│   ├── styles.css         # 全局样式
│   ├── client.tsx         # 客户端入口
│   └── ssr.tsx           # SSR 入口
├── app.config.ts         # TanStack Start 配置
├── drizzle.config.ts     # Drizzle ORM 配置
├── tailwind.config.js    # Tailwind CSS 配置
├── tsconfig.json         # TypeScript 配置
└── package.json
```

## 数据库表结构

### dormitories (宿舍表)
- id: 主键
- building: 楼栋号
- roomNumber: 房间号
- floor: 楼层
- studentCount: 学生人数
- status: 状态（normal/warning/danger）
- lastCheckDate: 最近检查日期

### current_records (电流记录表)
- id: 主键
- dormitoryId: 宿舍 ID
- timestamp: 记录时间
- currentValue: 电流值 (A)
- voltage: 电压值 (V)
- power: 功率 (W)
- powerFactor: 功率因数
- harmonicDistortion: 谐波畸变率 (%)
- isAnomaly: 是否异常
- anomalyType: 异常类型
- status: 状态（pending/confirmed/resolved/false_alarm）
- remark: 备注
- operatorId: 操作人 ID
- checkedAt: 检查时间

### alerts (告警表)
- id: 主键
- recordId: 关联记录 ID
- dormitoryId: 宿舍 ID
- alertType: 告警类型
- severity: 严重程度（low/medium/high/critical）
- message: 告警消息
- status: 状态（active/acknowledged/resolved/dismissed）
- createdAt: 创建时间
- acknowledgedAt: 确认时间
- resolvedAt: 解决时间
- acknowledgedBy: 确认人
- resolvedBy: 解决人
- resolutionNote: 解决备注

### users (用户表)
- id: 主键
- username: 用户名
- name: 姓名
- role: 角色（admin/operator）
- passwordHash: 密码哈希

## 已完成项

✅ 项目基础架构搭建（TanStack Start + TypeScript）
✅ 数据库 schema 设计与配置（Drizzle ORM + SQLite）
✅ 后端 API 路由（宿舍、记录、告警、统计）
✅ 实时监测页面
  - 数据统计卡片
  - 记录列表与筛选
  - 异常标记与状态流转
  - 记录录入表单
✅ 趋势分析页面
  - 三种图表类型切换（趋势图、柱状图、饼图）
  - 时间范围筛选
  - 待处理告警列表
  - 已确认告警处理
  - 全部告警记录
✅ 响应式布局适配
✅ Loading、空状态处理
✅ 示例数据种子脚本

## 简化项

⚠️ 用户认证：用户角色字段已预留，但实际登录认证功能简化
⚠️ 实时推送：数据刷新采用页面加载时刷新，未实现 WebSocket 实时推送
⚠️ 电流指纹算法：仅包含基础的异常标记，未实现 AI 指纹识别算法

## 未完成项

❌ 实际的用户登录认证
❌ 用户权限细粒度控制
❌ 电流波形可视化
❌ 数据导出功能
❌ 短信/邮件告警通知
❌ 宿舍信息管理页面
❌ 用户管理页面
❌ 高级筛选和搜索功能

## 已知限制

1. SQLite 数据库适合单节点部署，不支持分布式
2. 时间范围筛选的统计查询在数据量大时性能可能下降
3. 图表数据聚合粒度固定，暂不支持动态调整
4. 表单校验仅包含基础的必填和数值范围校验

## 实际验证功能

✅ 数据库初始化与示例数据插入
✅ 页面路由导航
✅ 数据列表渲染与筛选
✅ 记录录入功能
✅ 异常状态更新
✅ 告警确认与解决流程
✅ 三种图表类型切换渲染
✅ 时间范围切换数据更新
✅ 响应式布局（移动端/桌面端）
✅ Loading 状态显示

## 生产构建

```bash
# 构建生产版本
npm run build

# 启动生产服务器
npm run start
```

## 许可证

MIT
