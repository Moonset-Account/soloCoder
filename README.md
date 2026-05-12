# 高校后勤报修撮合平台

基于 Next.js 15 + TypeScript + Prisma + PostgreSQL + MinIO 开发的高校后勤维修服务平台。

## 功能特性

### 多角色系统
- **学生端**: 报修提单、楼栋平面图点位标注、工单查询、评价申诉、返修申请
- **宿管端**: 调度中台、工单分配、楼栋管理
- **班组长端**: 泳道看板拖拽流转、SLA升级、统计报表、审计日志
- **维修师傅端**: 抢单、上门签到、完工验收、移动端电子签字
- **库房管理员端**: 备件台账、库存管理、领用审批

### 核心功能
- ✅ 楼栋平面图点位报修
- ✅ 照片上传与标注
- ✅ 工单时间线追踪
- ✅ 泳道看板拖拽流转
- ✅ 抢单/派单模式
- ✅ 备件领用申请
- ✅ 移动端电子签字
- ✅ SLA服务级别升级
- ✅ 评价与申诉
- ✅ 返修申请
- ✅ 审计日志
- ✅ 响应式设计

## 技术栈

- **前端框架**: Next.js 15 (App Router)
- **语言**: TypeScript
- **数据库**: PostgreSQL
- **ORM**: Prisma
- **对象存储**: MinIO
- **样式**: Tailwind CSS
- **拖拽**: @dnd-kit
- **签名**: react-signature-canvas

## 快速开始

### 前置要求

- Node.js 18+
- PostgreSQL 14+
- MinIO (或使用 Docker 运行)

### 1. 克隆项目

```bash
git clone <repository-url>
cd SoloCoder-project
```

### 2. 安装依赖

```bash
npm install
```

### 3. 配置环境变量

复制 `.env.example` 为 `.env` 并修改配置:

```bash
cp .env.example .env
```

编辑 `.env` 文件:

```env
# 数据库连接
DATABASE_URL="postgresql://postgres:password@localhost:5432/campus_maintenance?schema=public"

# Next.js Auth
NEXTAUTH_SECRET="your-secret-key-here"
NEXTAUTH_URL="http://localhost:3000"

# MinIO 配置
MINIO_ENDPOINT="localhost"
MINIO_PORT=9000
MINIO_USE_SSL=false
MINIO_ACCESS_KEY="minioadmin"
MINIO_SECRET_KEY="minioadmin"
MINIO_BUCKET="campus-maintenance"

# JWT
JWT_SECRET="your-jwt-secret-key-here"
```

### 4. 启动 PostgreSQL

使用 Docker 启动 PostgreSQL:

```bash
docker run -d \
  --name campus-postgres \
  -e POSTGRES_DB=campus_maintenance \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=password \
  -p 5432:5432 \
  postgres:14
```

### 5. 启动 MinIO

使用 Docker 启动 MinIO:

```bash
docker run -d \
  --name campus-minio \
  -p 9000:9000 \
  -p 9001:9001 \
  -e MINIO_ROOT_USER=minioadmin \
  -e MINIO_ROOT_PASSWORD=minioadmin \
  minio/minio server /data --console-address ":9001"
```

访问 http://localhost:9001 创建名为 `campus-maintenance` 的 bucket。

### 6. 初始化数据库

```bash
# 生成 Prisma Client
npx prisma generate

# 执行数据库迁移
npx prisma migrate dev --name init

# 播种示例数据
npx prisma db seed
```

### 7. 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:3000 即可使用平台。

## 演示账号

系统预置了以下演示账号，密码均为 `password123`:

| 角色 | 邮箱 | 说明 |
|------|------|------|
| 学生 | student@demo.com | 可创建报修、查看工单 |
| 学生 | student2@demo.com | 备用学生账号 |
| 宿管 | dorm@demo.com | 可调度工单、管理楼栋 |
| 班组长 | leader@demo.com | 可查看看板、SLA管理 |
| 维修师傅 | worker@demo.com | 可抢单、处理工单 |
| 维修师傅 | worker2@demo.com | 备用师傅账号 |
| 库房管理员 | warehouse@demo.com | 可管理备件、审批领用 |

## 项目结构

```
├── app/                    # Next.js App Router
│   ├── api/               # API 路由
│   ├── dashboard/         # 仪表板
│   ├── dispatch/          # 调度中心
│   ├── orders/            # 工单详情
│   ├── student/           # 学生端
│   ├── worker/            # 师傅端
│   └── warehouse/         # 库房端
├── components/            # 组件
│   ├── layout/           # 布局组件
│   └── providers/        # Context Provider
├── lib/                   # 工具库
│   ├── prisma.ts         # Prisma 客户端
│   ├── auth.ts           # 认证相关
│   ├── minio.ts          # MinIO 相关
│   ├── audit.ts          # 审计日志
│   └── utils.ts          # 工具函数
├── prisma/                # 数据库相关
│   ├── schema.prisma     # 数据模型
│   └── seed.ts           # 种子数据
└── public/                # 静态资源
```

## 业务流程

### 报修流程
1. 学生在平面图上选择位置，填写报修信息
2. 上传问题照片，可添加标注
3. 提交工单，系统自动分配或等待抢单

### 处理流程
1. 维修工在可抢单列表接单
2. 师傅上门签到，开始维修
3. 如需备件，提交领用申请
4. 维修完成，学生验收签字

### 验收流程
1. 学生确认维修完成
2. 填写评价并电子签名
3. 如有问题可申请返修
4. 工单归档

## 数据库模型

- **User**: 用户表（多角色）
- **Building**: 楼栋表
- **Location**: 位置点表
- **WorkOrder**: 工单表
- **WorkOrderPhoto**: 工单照片表
- **WorkOrderTimeline**: 工单时间线
- **Comment**: 评论表
- **Part**: 备件表
- **PartUsage**: 备件领用表
- **Evaluation**: 评价表
- **AuditLog**: 审计日志表

## 命令说明

```bash
# 开发模式
npm run dev

# 构建生产版本
npm run build

# 启动生产服务器
npm start

# 代码检查
npm run lint

# Prisma Studio (数据库管理界面)
npx prisma studio

# 生成 Prisma Client
npx prisma generate

# 数据库迁移
npx prisma migrate dev

# 播种数据
npx prisma db seed
```

## 注意事项

1. 确保 PostgreSQL 和 MinIO 服务正常运行
2. 首次运行需要执行数据库迁移和种子数据
3. MinIO bucket 需要设置为 Public 访问权限
4. 生产环境请修改所有默认密码和密钥

## 许可证

MIT
