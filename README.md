# ICS Auto

Next.js + TypeScript + Tailwind CSS v3 + shadcn/ui 风格组件构建的文件批量转 ICS 日历平台。

## 启动

```bash
npm install
cp .env.example .env
npx prisma generate
npx prisma db push
npm run dev
```

访问 `http://localhost:3000`。先在 `.env` 配置 MySQL `DATABASE_URL`，执行建表后再注册登录。

## shadcn 初始化与组件命令

项目已经按 shadcn 约定将基础 UI 组件置于 `src/components/ui/`。若在新目录初始化：

```bash
npx shadcn@latest init
npx shadcn@latest add button input form alert table dialog tooltip card select
npm install framer-motion lucide-react
```

## 配置与安全

复制 `.env.example` 成 `.env`，配置 `AI_PRIMARY_*` 与 `AI_FALLBACK_*`。解析按主站 Terra、主站 GPT-5.4、兜底站 Terra、兜底站 GPT-5.4 的顺序自动切换。密钥仅由服务端使用，切勿写入 `NEXT_PUBLIC_*` 变量或提交 `.env`。

解析 hook 位于 `src/hooks/use-findcg-parser.ts`；服务端请求封装读取上述环境变量。生产环境务必替换 `JWT_SECRET`，并配合真实邮件服务替换重置验证码的开发日志输出。

## 功能说明

- 注册、登录、邮件验证码找回密码、Cookie + localStorage 登录态、路由中间件保护。
- 每一条历史文件以 `userId` 外键过滤，接口删除与读取均再次校验所属用户。
- 支持 PDF/JPG/PNG/Excel/CSV/Word/TXT，多文件与 20MB 单文件限制；AI 返回的模糊信息会标为待确认。
- 编辑表格后生成 RFC5545 ICS，兼容 Apple Calendar、Google Calendar、Outlook 和常见移动端日历。

## 生产部署

设置 `.env` 环境变量后执行：

```bash
npm run build
npm start
```

应用使用 MySQL 8 持久化用户、日历和历史文件数据。启动命令会执行幂等的 `prisma db push`，后续部署不会清空已有数据。

### Zeabur

启动命令会自动运行 `prisma db push` 建表。在 Zeabur 设置远程 MySQL 连接：

```env
DATABASE_URL=mysql://ics_auto:URL编码后的密码@数据库地址:3306/ics_auto?sslaccept=accept_invalid_certs
JWT_SECRET=请替换为至少32位随机字符串
```

同时在 Zeabur 环境变量中配置 `.env.example` 列出的 AI 服务变量；不要把真实密钥提交到 Git。

邮箱验证码注册使用现有 Next.js Node API 和 Prisma，不改变生产启动命令。Zeabur 还需配置：

```env
QQ_EMAIL=发件QQ邮箱
QQ_EMAIL_AUTH_CODE=QQ邮箱SMTP授权码
```

QQ 邮箱 SMTP 固定使用 `smtp.qq.com:465` 和 TLS。部署时 `prisma db push` 会自动创建 `EmailVerification` 表。
