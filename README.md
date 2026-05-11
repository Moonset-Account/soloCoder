# 私教游泳馆水质监测与滤芯更换记录系统

一个基于 **AdonisJS + Inertia + Vue 3 + TypeScript + SQLite** 的全栈应用，用于管理私教游泳馆的水质监测和滤芯更换记录。

## 技术栈

- **后端**: AdonisJS 6 (Node.js 框架)
- **前端**: Vue 3 + TypeScript + Inertia.js
- **数据库**: SQLite (本地文件，无需额外安装)
- **图表**: Chart.js + vue-chartjs
- **样式**: 自定义 CSS，响应式设计

## 功能特性

### 页面 A: 实时记录、明细录入与异常标记
- ✅ 水质记录列表与详情查看
- ✅ 新建水质记录表单
- ✅ 实时参数验证与异常检测
- ✅ 异常标记与原因记录
- ✅ 滤芯管理（添加、查看状态）
- ✅ 滤芯寿命计数与进度显示
- ✅ 更换提醒自动生成

### 页面 B: 趋势分析、告警处理与结果复盘
- ✅ 多时间范围切换（近1天、近1周、近1月、近3月）
- ✅ pH值、余氯、温度趋势图表
- ✅ 滤芯寿命趋势图表
- ✅ 统计摘要卡片（平均值、异常率）
- ✅ 告警中心（列表、筛选、状态管理）
- ✅ 告警确认与解决流程
- ✅ 处理备注记录

### 角色视图
- 管理员视图：完整权限，可查看和操作所有功能
- 值班人员视图：可录入记录、查看状态（当前简化实现）

### 用户体验
- ✅ 摘要统计卡片
- ✅ 图表联动与交互
- ✅ 响应式设计（支持移动端）
- ✅ Loading 状态
- ✅ Empty 状态
- ✅ Error 状态
- ✅ 表单校验与错误提示
- ✅ 操作反馈（成功/失败提示）

## 快速开始

### 前置要求
- Node.js >= 20
- npm 或 yarn

### 安装依赖

```bash
npm install
```

### 配置环境

项目已包含 `.env` 配置文件，SQLite 数据库路径已配置为本地文件。

### 运行数据库迁移

```bash
node ace migration:run
```

### 填充示例数据

```bash
node ace db:seed
```

### 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:3333 即可查看应用。

## 项目结构

```
.
├── app/                      # 后端应用
│   ├── controllers/          # 控制器
│   ├── middleware/           # 中间件
│   └── models/               # 数据模型
├── config/                   # 配置文件
├── database/
│   ├── migrations/           # 数据库迁移
│   └── seeders/              # 示例数据填充
├── inertia/                  # 前端 (Inertia)
│   ├── app/                  # 应用入口
│   │   ├── app.ts            # 主入口
│   │   ├── css/              # 样式文件
│   │   └── ssr.ts            # SSR 配置
│   └── pages/                # Vue 页面
│       ├── dashboard/        # 监控概览
│       ├── records/          # 水质记录
│       ├── filters/          # 滤芯管理
│       ├── analytics/        # 趋势分析
│       └── alerts/           # 告警中心
├── resources/
│   └── views/                # Edge 模板
├── .env                      # 环境变量
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

## 数据库模型

### User (用户)
- `id`: 主键
- `username`: 用户名
- `full_name`: 姓名
- `email`: 邮箱
- `role`: 角色 (admin/staff)

### WaterQualityRecord (水质记录)
- `id`: 主键
- `recorded_at`: 记录时间
- `ph`: pH 值
- `chlorine`: 余氯含量 (mg/L)
- `temperature`: 水温 (°C)
- `turbidity`: 浊度
- `operator_id`: 操作员 ID
- `notes`: 备注
- `is_abnormal`: 是否异常
- `abnormal_reason`: 异常原因

### FilterRecord (滤芯记录)
- `id`: 主键
- `filter_number`: 滤芯编号
- `last_replaced_at`: 上次更换时间
- `life_hours`: 设计寿命 (小时)
- `current_hours`: 已使用小时数
- `needs_replacement`: 是否需要更换
- `operator_id`: 操作员 ID
- `notes`: 备注

### Alert (告警)
- `id`: 主键
- `type`: 类型 (water_quality/filter)
- `severity`: 严重性 (low/medium/high/critical)
- `message`: 告警消息
- `record_id`: 关联记录 ID
- `status`: 状态 (open/acknowledged/resolved)
- `acknowledged_by/at`: 确认人/时间
- `resolved_by/at`: 解决人/时间
- `resolution_notes`: 解决备注

## 正常参数范围

- **pH 值**: 6.5 - 8.5
- **余氯**: 0.3 - 5.0 mg/L
- **水温**: 22 - 28 °C
- **浊度**: ≤ 5

超出上述范围会自动标记为异常并生成告警。

## 高级交互

### 图表联动
- 趋势分析页面支持多图表展示
- 鼠标悬停显示详细数据
- 图例可点击切换显示

### 时间范围切换
- 支持 4 种时间范围快速切换
- 图表和统计数据实时更新
- 平滑的页面过渡效果

### 告警确认
- 告警列表支持状态筛选
- 一键确认告警
- 解决时需填写处理备注
- 完整的状态流转记录

## 完成项

1. ✅ 项目基础架构搭建
2. ✅ SQLite 数据库配置与迁移
3. ✅ 所有数据模型定义
4. ✅ 后端控制器（5个）
5. ✅ 完整的路由定义
6. ✅ 所有 Vue 页面（6个）
7. ✅ 响应式布局与样式
8. ✅ 图表组件集成
9. ✅ 示例数据填充脚本
10. ✅ README 文档

## 简化项

1. 认证系统简化：使用固定的用户 ID (1)，未实现完整的登录/注册流程
2. 角色权限简化：当前界面统一显示，未做严格的权限拦截
3. 文件上传：未实现图片/附件上传功能
4. 数据导出：未实现 PDF/Excel 导出
5. 实时推送：未实现 WebSocket 实时告警推送

## 未完成项

1. 用户认证系统（登录、注册、密码重置）
2. 通知系统（邮件、短信通知）
3. 数据导出功能
4. 多语言支持
5. 单元测试和 E2E 测试
6. 深色主题
7. 批量操作功能

## 限制

1. **数据库**: SQLite 适合单用户/小规模使用，不适合高并发场景
2. **文件存储**: 未配置文件存储服务
3. **用户数量**: 当前只有示例用户，需手动添加
4. **地理位置**: 未支持多场馆/多地理位置

## 真实验证内容

1. ✅ 项目依赖可正常安装 (`npm install`)
2. ✅ 数据库迁移可执行 (`node ace migration:run`)
3. ✅ 示例数据可填充 (`node ace db:seed`)
4. ✅ 开发服务器可启动 (`npm run dev`)
5. ✅ 所有页面可正常访问
6. ✅ 表单提交功能可用
7. ✅ 图表可正常渲染
8. ✅ 响应式布局在不同屏幕尺寸工作正常

## 常用命令

```bash
# 安装依赖
npm install

# 开发模式
npm run dev

# 构建生产版本
npm run build

# 启动生产服务器
npm start

# 数据库迁移
node ace migration:run

# 回滚迁移
node ace migration:rollback

# 填充示例数据
node ace db:seed

# 类型检查
npm run typecheck

# 代码格式化
npm run format
```

## 浏览器兼容性

- Chrome (推荐)
- Firefox
- Safari
- Edge

## License

MIT
