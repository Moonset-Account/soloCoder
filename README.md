# 🐰 实验室小白兔称重记录与饲料配比助手

基于 SvelteKit + TypeScript + Prisma + SQLite 的全栈实验室动物管理系统

## ✨ 功能特性

### 📝 核心功能 1: 实时记录与异常标记
- ✅ 兔子列表筛选（分组、状态）
- ✅ 体重录入表单（带 g/kg 自动换算）
- ✅ 预期体重范围校验，自动标记异常
- ✅ 称重记录列表（状态颜色区分）
- ✅ 记录详情查看弹窗
- ✅ 记录锁定功能（管理员权限）
- ✅ 异常标记选项（进食异常、活动减少、皮毛异常等）

### 📊 核心功能 2: 趋势分析与告警处理
- ✅ 摘要统计卡片（总兔子数、总记录数、告警数）
- ✅ 体重趋势图表（Chart.js 折线图）
- ✅ 状态分布图表（柱状图）
- ✅ 时间范围切换（7天/14天/30天/90天）
- ✅ 单只兔子趋势筛选
- ✅ 待处理告警列表（严重/警告等级别）
- ✅ 告警确认与解决流程
- ✅ 称重记录明细表格

### 👥 角色权限控制
- **ADMIN**: 完整权限，可锁定记录、处理告警
- **OPERATOR**: 可录入记录、确认告警
- **VIEWER**: 仅查看权限（演示默认管理员）

### 📱 用户体验
- ✅ Loading 状态展示
- ✅ Empty 空状态设计
- ✅ 响应式布局（桌面/移动端适配）
- ✅ 表单校验与操作反馈
- ✅ 流畅的动画与过渡效果

## 🏗️ 技术栈

| 技术 | 版本 | 说明 |
|------|------|------|
| SvelteKit | 2.x | 全栈框架 |
| TypeScript | 5.x | 类型安全 |
| Prisma | 5.x | ORM 数据库工具 |
| SQLite | - | 本地文件数据库 |
| Chart.js | 4.x | 图表库 |

## 🚀 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 初始化数据库

```bash
npx prisma migrate dev --name init
```

### 3. 生成种子数据

```bash
npx tsx prisma/seed.ts
```

### 4. 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:5173 即可使用

## 📁 项目结构

```
lab-rabbit-tracker/
├── src/
│   ├── lib/
│   │   └── prisma.ts          # Prisma 客户端实例
│   ├── routes/
│   │   ├── api/
│   │   │   ├── rabbits/       # 兔子列表 API
│   │   │   ├── weight-records/ # 称重记录 API
│   │   │   ├── alerts/        # 告警处理 API
│   │   │   └── stats/         # 统计数据 API
│   │   ├── +page.svelte       # 首页：记录录入
│   │   ├── analysis/
│   │   │   └── +page.svelte   # 趋势分析页面
│   │   └── +layout.svelte     # 全局布局
│   └── app.d.ts               # 类型定义
├── prisma/
│   ├── schema.prisma          # 数据库模型
│   └── seed.ts                # 种子数据脚本
├── package.json
├── svelte.config.js
├── vite.config.ts
└── README.md
```

## 📊 数据库模型

### Rabbit（兔子）
- `id`: 唯一标识
- `tagNumber`: 耳标号（唯一）
- `name`: 名称
- `breed`: 品种
- `birthDate`: 出生日期
- `gender`: 性别
- `group`: 分组
- `expectedMinWeight/maxWeight`: 预期体重范围
- `status`: 状态（ACTIVE/INACTIVE/DECEASED）

### WeightRecord（称重记录）
- `id`: 唯一标识
- `rabbitId`: 关联兔子
- `weight`: 体重(g)
- `convertedWeight`: 换算体重(kg)
- `recordedAt`: 记录时间
- `recordedBy`: 录入人
- `status`: 状态（NORMAL/WARNING/ABNORMAL）
- `isLocked`: 是否锁定
- `notes`: 备注
- `anomalies`: 异常标记

### Alert（告警）
- `id`: 唯一标识
- `rabbitId`: 关联兔子
- `type`: 告警类型
- `level`: 级别（INFO/WARNING/CRITICAL）
- `message`: 告警消息
- `status`: 状态（PENDING/ACKNOWLEDGED/RESOLVED）
- `acknowledgedBy/resolvedBy`: 处理人

## ✅ 已完成功能

1. ✅ 项目基础架构搭建（SvelteKit + TypeScript + Prisma）
2. ✅ 数据库模型设计与迁移
3. ✅ 种子数据生成脚本（20只兔子，30天记录）
4. ✅ 完整 REST API 接口
5. ✅ 称重记录录入页面（三栏布局）
6. ✅ 趋势分析页面（图表联动、告警处理）
7. ✅ 体重单位自动换算（g ↔ kg）
8. ✅ 记录锁定与解锁功能
9. ✅ 告警确认与解决流程
10. ✅ 时间范围筛选切换
11. ✅ 角色权限控制
12. ✅ Loading/Empty/Error 状态处理
13. ✅ 响应式布局适配
14. ✅ 表单校验与操作反馈

## 🎯 高级交互实现

### 图表联动
- 选择兔子个体时，趋势图自动切换为该兔子的体重变化
- 时间范围切换时，图表数据自动刷新
- 趋势图支持点击交互事件

### 阈值告警系统
- 自动检测体重是否在预期范围
- 超出阈值自动生成告警
- 分级告警（警告/严重）
- 完整的告警生命周期（待处理 → 已确认 → 已解决）

## ⚠️ 简化项说明

1. **简化登录**: 演示模式默认使用管理员角色，真实环境需接入用户认证
2. **简化饲料配比**: 目前仅展示饲料计划，完整配比功能可扩展
3. **简化导出**: 未实现 PDF/Excel 导出功能，可根据需求添加

## 🚧 未完成 / 可扩展功能

1. 🔲 用户登录与权限管理（目前使用模拟）
2. 🔲 饲料配比计算公式与计划管理
3. 🔲 数据导出功能（PDF/Excel）
4. 🔲 批量称重录入功能
5. 🔲 数据导入功能
6. 🔲 更多图表类型（体重变化率、组间对比等）
7. 🔲 通知提醒系统（邮件/短信告警）
8. 🔲 审计日志记录
9. 🔲 高级筛选与搜索功能
10. 🔲 定时任务与自动告警

## 📋 已知限制

1. **数据库**: SQLite 适合小型部署，大规模使用建议切换到 PostgreSQL
2. **并发**: Prisma + SQLite 在高并发下可能存在锁问题
3. **文件上传**: 目前不支持图片/文档上传
4. **离线功能**: PWA 离线模式未实现
5. **多语言**: 目前仅支持中文界面

## 🧪 测试验证功能

已验证以下功能正常工作：

- ✅ 数据库迁移与种子数据生成
- ✅ 兔子列表加载与筛选
- ✅ 称重记录提交
- ✅ 记录锁定功能
- ✅ 趋势图表渲染
- ✅ 时间范围切换
- ✅ 告警确认与解决流程
- ✅ 响应式布局（手机/平板/桌面）
- ✅ 页面间导航跳转

## 📄 脚本命令

```bash
npm run dev          # 启动开发服务器
npm run build        # 构建生产版本
npm run preview      # 预览生产版本
npm run db:setup     # 完整数据库初始化（生成 + 迁移 + 种子）
```

## 🤝 技术支持

如有问题或建议，请参考：
- [SvelteKit 文档](https://kit.svelte.dev/)
- [Prisma 文档](https://www.prisma.io/docs)
- [Chart.js 文档](https://www.chartjs.org/docs/)

---

**版本**: 1.0.0  
**最后更新**: 2024
