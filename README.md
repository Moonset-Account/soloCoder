# 洗车店月卡核销与施工排位大屏系统

一个基于 **Qwik City + TypeScript + SQLite** 的全栈洗车店管理系统，提供月卡核销、任务排队、施工管理等核心功能。

## 功能特性

### 核心功能
- **任务管理**：任务池、排队队列、状态流转（待审核 → 排队中 → 施工中 → 已完成）
- **进度看板**：实时监控施工进度、工位状态、施工人员负载
- **核销记录**：历史记录查询、状态回查、退款处理
- **会员管理**：会员卡管理、余额查询、开卡充值

### 高级交互
- ✅ **优先级排序**：支持普通/高优/VIP三级优先级
- ✅ **队列调整**：任务可在队列中重新排序
- ✅ **批量状态变更**：支持批量加入排队、批量取消
- ✅ **详情抽屉**：任务详情侧边栏，包含时间线和操作按钮

### 角色权限
- **管理员**：完整权限，可新建任务、管理会员、批量操作
- **施工员**：查看任务、更新状态、开始/完成施工

### 前端特性
- 📱 响应式设计：桌面端和移动端适配
- 🎨 现代化UI：渐变色彩、卡片布局、动画效果
- 🔍 筛选排序：按状态、卡类型、搜索关键词筛选
- ⚡ 实时反馈：操作成功/失败提示、加载状态
- 📊 数据可视化：当日负载统计、进度条、状态分布

## 技术栈

- **前端框架**: Qwik City (基于Qwik)
- **语言**: TypeScript
- **数据库**: SQLite (better-sqlite3)
- **样式**: Tailwind CSS
- **构建工具**: Vite

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 初始化数据库

数据库会在首次访问时自动初始化，包含示例数据。

数据库文件位置：`data/car_wash.db`

### 3. 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:5173 即可使用系统。

### 4. 生产构建

```bash
npm run build
npm run preview
```

## 演示账号

| 角色 | 用户名 | 密码 |
|------|--------|------|
| 管理员 | admin | admin123 |
| 施工员 | worker1 | worker123 |
| 施工员 | worker2 | worker123 |

## 示例数据

系统初始化时会自动创建以下示例数据：

### 会员
- 张三 (京A12345) - 月卡，10次
- 李四 (京B67890) - 季卡，30次
- 王五 (京C11111) - 年卡，100次
- 赵六 (京D22222) - 月卡，5次（已使用5次）
- 钱七 (京E33333) - 次卡，5次（剩余3次）

### 工位
- 工位1：精洗
- 工位2：精洗
- 工位3：普洗
- 工位4：普洗
- 工位5：打蜡

### 任务
系统预置了多个不同状态的任务，涵盖各种场景。

## 目录结构

```
.
├── data/                          # 数据库文件目录
│   └── car_wash.db               # SQLite数据库
├── public/                        # 静态资源
│   └── manifest.json
├── src/
│   ├── components/               # 组件
│   │   └── router-head/
│   │       └── router-head.tsx
│   ├── lib/                       # 工具库
│   │   ├── db/                   # 数据库
│   │   │   └── index.ts
│   │   ├── services/             # 业务逻辑
│   │   │   ├── authService.ts
│   │   │   ├── memberService.ts
│   │   │   ├── taskService.ts
│   │   │   └── workstationService.ts
│   │   └── types/                # 类型定义
│   │       └── index.ts
│   ├── routes/                   # 路由
│   │   ├── api/                   # API端点
│   │   │   ├── login/
│   │   │   ├── members/
│   │   │   ├── tasks/
│   │   │   ├── verifications/
│   │   │   ├── workers/
│   │   │   └── workstations/
│   │   ├── dashboard/             # 进度看板页面
│   │   │   └── index.tsx
│   │   ├── login/                 # 登录页面
│   │   │   └── index.tsx
│   │   ├── members/               # 会员管理页面
│   │   │   └── index.tsx
│   │   ├── verifications/         # 核销记录页面
│   │   │   └── index.tsx
│   │   ├── index.tsx              # 首页（任务管理）
│   │   └── layout.tsx             # 全局布局
│   ├── entry.dev.tsx              # 开发入口
│   ├── entry.ssr.tsx              # SSR入口
│   ├── global.css                 # 全局样式
│   └── root.tsx                   # 根组件
├──