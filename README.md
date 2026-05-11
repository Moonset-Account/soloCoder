# 果园产地直发称重贴标一体化工具

一款基于 Nuxt 3 + TypeScript + SQLite 的果园产地直发称重贴标管理系统。

## 技术栈

- **前端框架**: Nuxt 3 + Vue 3 + TypeScript
- **数据库**: SQLite (better-sqlite3)
- **状态管理**: Pinia
- **样式**: Tailwind CSS
- **UI 组件**: 原生 Vue 组件（无第三方 UI 库依赖）

## 功能特性

### 页面 A - 称重录入（/weighing）
- **规格选择**: 下拉选择产品规格（苹果品种、包装规格）
- **重量录入**: 输入总重量，自动计算件数和金额
- **规格换算**: 根据单件重量自动换算件数，支持手动调整实际件数
- **偏差计算**: 实时显示重量偏差，偏差过大时高亮警告
- **待处理订单列表**: 显示称重中、已锁定、已打印的订单
- **批量锁定**: 管理员可批量勾选订单进行锁定
- **打印队列**: 实时显示待打印和打印中的任务

### 页面 B - 统计查询（/stats）
- **当日统计**: 订单数、总重量、总金额、锁定数、异常数
- **历史记录**: 支持按订单号、操作员、产品名搜索
- **状态筛选**: 全部/称重中/已锁定/已打印/已完成/异常
- **日期筛选**: 按日期范围筛选
- **异常单回查**: 专门的异常单标签页，显示异常原因
- **打印记录**: 打印历史和补打次数记录
- **批量完成**: 管理员可批量完成已打印订单

### 订单状态流转
```
weighing (称重中) → locked (已锁定) → printed (已打印) → completed (已完成)
                          ↓
                    exception (异常)
```

### 角色权限
- **管理员 (admin)**: 所有操作权限 + 批量操作 + 管理规格
- **执行者 (worker)**: 称重录入、锁定、打印等基础操作

## 目录结构

```
├── app.vue                 # 应用入口
├── nuxt.config.ts          # Nuxt 配置
├── package.json            # 依赖配置
├── tailwind.config.js      # Tailwind 配置
├── tsconfig.json           # TypeScript 配置
├── assets/
│   └── css/
│       └── main.css        # 全局样式和 Tailwind 指令
├── components/
│   └── OrderDrawer.vue     # 订单详情抽屉组件
├── composables/
│   └── useApi.ts           # API 请求封装
├── layouts/
│   └── default.vue         # 主布局（侧边栏导航）
├── middleware/
│   └── auth.global.ts      # 全局认证中间件
├── pages/
│   ├── login.vue           # 登录页
│   ├── weighing.vue        # 称重录入页
│   └── stats.vue           # 统计查询页
├── scripts/
│   └── seed.js             # 种子数据脚本
├── server/
│   ├── api/                # API 路由
│   │   ├── auth/           # 认证接口
│   │   ├── orders/         # 订单接口
│   │   ├── print.get.ts    # 打印任务查询
│   │   ├── print.post.ts   # 创建打印任务
│   │   ├── specs.get.ts    # 规格查询
│   │   ├── specs.post.ts   # 规格创建
│   │   └── stats/          # 统计接口
│   └── utils/
│       ├── auth.ts         # 认证工具
│       ├── database.ts     # 数据库初始化
│       └── repository.ts   # 数据访问层
├── stores/
│   └── auth.ts             # 认证状态管理
├── types/
│   └── index.ts            # TypeScript 类型定义
├── utils/
│   └── index.ts            # 工具函数
└── data/                   # SQLite 数据库文件目录
```

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 初始化数据库并填充示例数据

```bash
npm run seed
```

这将创建 SQLite 数据库文件 `data/database.db` 并填充示例数据。

### 3. 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:3000

### 4. 演示账号

| 角色 | 用户名 | 密码 |
|------|--------|------|
| 管理员 | admin | admin123 |
| 执行者 | worker | worker123 |

## 数据库表结构

### users（用户表）
- id: 主键
- username: 用户名（唯一）
- password: 密码哈希
- name: 姓名
- role: 角色（admin/worker）
- created_at: 创建时间
- updated_at: 更新时间

### user_sessions（会话表）
- id: 主键
- user_id: 用户ID
- token: 会话Token
- created_at: 创建时间
- expires_at: 过期时间

### product_specs（产品规格表）
- id: 主键
- name: 产品名称
- variety: 品种
- spec_name: 规格名称
- unit_weight: 单件重量(kg)
- package_count: 每箱数量
- unit_price: 单价(元)
- description: 描述
- is_active: 是否启用
- created_at: 创建时间
- updated_at: 更新时间

### orders（订单表）
- id: 主键
- order_no: 订单号
- spec_id: 规格ID
- spec_name: 规格名称
- total_weight: 总重量
- calculated_count: 计算件数
- actual_count: 实际件数
- deviation: 偏差
- unit_price: 单价
- total_amount: 总金额
- status: 状态
- operator_id: 操作员ID
- operator_name: 操作员姓名
- locked_at: 锁定时间
- printed_at: 打印时间
- completed_at: 完成时间
- exception_reason: 异常原因
- created_at: 创建时间
- updated_at: 更新时间

### print_tasks（打印任务表）
- id: 主键
- order_id: 订单ID
- order_no: 订单号
- print_count: 打印次数
- reprint_count: 补打次数
- last_printed_at: 最后打印时间
- status: 状态
- error_message: 错误信息
- created_at: 创建时间
- updated_at: 更新时间

## API 接口

### 认证
- `POST /api/auth/login` - 登录
- `POST /api/auth/logout` - 退出
- `GET /api/auth/me` - 获取当前用户

### 产品规格
- `GET /api/specs` - 获取规格列表（?active=true 仅启用）
- `POST /api/specs` - 创建规格（管理员）

### 订单
- `POST /api/orders` - 创建订单
- `GET /api/orders` - 查询订单列表
  - 参数: page, pageSize, status, dateFrom, dateTo, search, sortBy, sortOrder
- `GET /api/orders/:id` - 获取订单详情
- `PUT /api/orders/:id/status` - 更新订单状态
- `PUT /api/orders/batch-status` - 批量更新状态（管理员）

### 打印
- `POST /api/print` - 创建打印任务
- `GET /api/print` - 查询打印任务列表

### 统计
- `GET /api/stats/daily` - 当日统计

## 构建部署

### 构建生产版本

```bash
npm run build
```

### 预览生产版本

```bash
npm run preview
```

## 注意事项

1. **数据库位置**: 数据库文件默认存储在 `data/database.db`，首次运行会自动创建
2. **密码安全**: 演示环境使用简单哈希，生产环境应使用 bcrypt 等强加密
3. **会话管理**: 会话 Token 存储在 localStorage，24 小时后过期
4. **打印模拟**: 打印功能为模拟实现，实际使用需对接真实打印机驱动

## 示例数据说明

种子脚本会创建以下示例数据：

- **产品规格**: 红富士10斤装、红富士5斤装、冰糖心8斤装、花牛12斤装、黄金帅6斤装（停用）
- **订单**: 10条订单，涵盖各种状态（称重中、已锁定、已打印、已完成、异常）
- **打印记录**: 6条打印记录，部分包含补打记录
- **用户**: admin(管理员)、worker(执行者)
