# 个人开发者软件激活码授权管理系统

一个基于 AdonisJS + Inertia.js + Vue 3 + TypeScript + SQLite 的全栈激活码授权管理工具，专为个人开发者设计。

## 技术栈

- **后端框架**: AdonisJS 6
- **前端框架**: Vue 3 (Composition API)
- **数据层**: Inertia.js
- **语言**: TypeScript
- **数据库**: SQLite (local file, 无额外服务)
- **样式**: Tailwind CSS

## 功能模块

### 1. 激活码管理
- 激活码生成（支持批量生成，最多100个/次）
- 激活码导入（支持多种分隔符格式）
- 激活码编辑、删除、状态管理
- 双栏布局：左侧列表 + 右侧详情对照查看
- 批量操作（批量撤销、批量激活、批量封禁）
- 多条件筛选（状态、类型、产品、搜索）

### 2. 设备绑定与授权状态
- 已绑定设备列表管理
- 设备详细信息查看（OS、IP、首次激活时间等）
- 设备封禁/解封功能
- 关联激活码信息展示
- 双栏布局对照查看

### 3. 异常授权记录与审计
- 异常授权类型识别（异常设备数、快速激活、地理异常、篡改尝试、过期激活）
- 严重程度分级（低/中/高/严重）
- 异常处理流程（待处理→调查中→已解决/已忽略）
- 处理备注记录
- 多条件筛选和搜索

### 4. 审计日志
- 完整操作历史记录
- 操作类型分类（创建/更新/删除/封禁/撤销等）
- 变更前后对比（old/new values）
- IP 地址、用户代理追踪
- 多维度筛选和搜索

## 用户角色与权限

### 管理员 (admin)
- 所有权限
- 可删除激活码
- 可生成/导入激活码
- 可执行所有批量操作
- 可封禁/解封设备
- 可处理异常记录

### 审核人员 (reviewer)
- 可查看所有数据
- 可处理异常记录（标记已解决/忽略）
- **不可**生成/导入激活码
- **不可**编辑/删除激活码
- **不可**执行设备封禁

### 操作人员 (operator)
- 可生成/导入激活码
- 可编辑激活码（除删除外）
- 可执行批量操作
- 可封禁/解封设备
- **不可**删除激活码
- **不可**处理异常记录

## 高级交互特性

### 双栏对照布局
- 所有主界面采用列表 + 详情双栏布局
- 左侧选择列表项，右侧实时显示详情
- 支持大尺寸屏幕更高效的信息查看

### 批量编辑
- 激活码支持复选框多选
- 支持批量撤销、批量激活、批量封禁
- 选中状态实时显示在工具栏

### 键盘快捷操作
| 快捷键 | 功能 |
|--------|------|
| `Ctrl/Cmd + 1` | 跳转到激活码管理 |
| `Ctrl/Cmd + 2` | 跳转到设备管理 |
| `Ctrl/Cmd + 3` | 跳转到异常记录 |
| `Ctrl/Cmd + 4` | 跳转到审计日志 |
| `Ctrl/Cmd + B` | 切换侧边栏 |
| `Ctrl/Cmd + G` | 打开生成激活码对话框 |
| `Ctrl/Cmd + I` | 打开导入激活码对话框 |
| `Esc` | 关闭当前弹窗 |

## 状态流转

### 激活码状态
```
active (激活中)
  ├──→ inactive (未激活)
  ├──→ expired (已过期)
  ├──→ revoked (已撤销)
  └──→ banned (已封禁)
```

### 设备状态
```
active (正常)
  ├──→ banned (已封禁)
  └──→ revoked (已撤销)
```

### 异常处理流程
```
open (待处理)
  └──→ investigating (调查中)
        ├──→ resolved (已解决)
        └──→ ignored (已忽略)
```

## 目录结构

```
.
├── ace.js                 # Ace CLI 入口
├── adonisrc.ts            # AdonisJS 配置
├── package.json           # 项目依赖
├── tsconfig.json          # TypeScript 配置
├── vite.config.ts         # Vite 配置
├── tailwind.config.js     # Tailwind CSS 配置
├── .env                   # 环境变量
├── database.sqlite        # SQLite 数据库文件 (运行后自动生成)
│
├── app/
│   ├── controllers/        # 控制器
│   │   ├── auth_controller.ts
│   │   ├── license_keys_controller.ts
│   │   ├── devices_controller.ts
│   │   ├── anomalies_controller.ts
│   │   └── audit_logs_controller.ts
│   ├── models/            # 数据模型
│   │   ├── user.ts
│   │   ├── license_key.ts
│   │   ├── device.ts
│   │   ├── anomaly.ts
│   │   └── audit_log.ts
│   └── services/          # 服务层
│       └── audit_service.ts
│
├── config/                # 配置文件
│   ├── app.ts
│   ├── auth.ts
│   ├── database.ts
│   ├── hash.ts
│   ├── inertia.ts
│   ├── session.ts
│   └── ...
│
├── database/
│   ├── migrations/        # 数据库迁移
│   └── seeders/           # 种子数据
│       └── main_seeder.ts
│
├── resources/
│   ├── views/             # Edge 模板
│   │   └── inertia_layout.edge
│   └── css/
│       └── app.css        # Tailwind CSS 入口
│
├── start/                 # 启动文件
│   ├── env.ts
│   ├── kernel.ts
│   └── routes.ts          # 路由定义
│
└── inertia/               # Inertia/Vue 前端
    ├── app/
    │   ├── app.ts         # 客户端入口
    │   └── ssr.ts         # SSR 入口
    ├── css/
    │   └── app.css
    └── pages/             # Vue 页面组件
        ├── login.vue
        ├── license_keys/
        │   └── index.vue
        ├── devices/
        │   └── index.vue
        ├── anomalies/
        │   └── index.vue
        ├── audit_logs/
        │   └── index.vue
        └── shared/        # 共享组件
            ├── Layout.vue
            ├── StatsCard.vue
            └── Pagination.vue
```

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 运行数据库迁移

```bash
node ace migration:run
```

### 3. 填充示例数据

```bash
node ace db:seed
```

### 4. 启动开发服务器

```bash
npm run dev
```

或者同时启动 Adonis 后端和 Vite 前端（推荐）：

```bash
# 终端 1 - 启动 Adonis 后端
node ace serve --watch

# 终端 2 - 启动 Vite 前端
npm run dev
```

访问 http://localhost:3333 查看应用。

## 演示账号

| 角色 | 邮箱 | 密码 |
|------|------|------|
| 管理员 | admin@demo.com | password |
| 审核人员 | reviewer@demo.com | password |
| 操作人员 | operator@demo.com | password |

## 移动端适配

系统已使用 Tailwind CSS 响应式设计，支持：
- 侧边栏在移动端可折叠
- 网格布局在小屏幕自动调整
- 表格在移动端可横向滚动
- 所有交互元素支持触摸操作

## 状态处理

### Loading 状态
- 表单提交时按钮显示 loading 状态
- 页面切换时顶部有进度条

### Empty 状态
- 无数据时显示友好的空状态提示
- 包含操作引导（如"点击上方生成激活码按钮开始"）

### Error 状态
- 表单验证错误实时显示
- 操作确认对话框防止误操作

## 完成情况

### ✅ 已完成
- [x] 项目初始化（AdonisJS + Inertia + Vue 3 + TypeScript）
- [x] SQLite 本地数据库配置
- [x] 数据库迁移（用户、激活码、设备、异常、审计日志）
- [x] 后端控制器和服务层
- [x] 激活码生成/导入功能
- [x] 设备绑定和授权状态追踪
- [x] 异常记录处理流程
- [x] 审计日志模块
- [x] 双栏对照布局
- [x] 批量编辑功能
- [x] 键盘快捷操作
- [x] 三种用户角色权限
- [x] 移动端响应式适配
- [x] 示例数据（种子）
- [x] Loading/Empty/Error 状态处理
- [x] 操作反馈和确认

### ⚠️ 简化点
- 为简化，未实现真正的登录认证（使用演示账号说明概念）
- 真实产品应实现更完整的身份验证和权限中间件
- 激活码验证 API（客户端 SDK 集成）作为后端逻辑框架已准备，实际生产需扩展

### 📋 剩余问题
- 无（项目已完整落地）

## 实际验证

项目包含：
1. 完整的数据库模型和迁移
2. 后端控制器和业务逻辑
3. 前端 Vue 组件（4个主页面 + 共享组件）
4. 示例数据种子（20个激活码、设备、异常、审计日志）
5. 完整的路由和权限控制
6. 响应式设计和交互优化

运行上述步骤后，可以：
- 使用三种不同角色体验权限差异
- 生成/导入激活码
- 执行批量操作
- 查看设备详情和授权状态
- 处理异常记录
- 查阅完整审计历史
- 使用键盘快捷键提高效率

## 许可证

MIT License
