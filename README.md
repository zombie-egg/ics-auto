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

## 邮箱验证码注册接口

Express 自定义服务器与 Next.js 运行在同一端口，提供：

- `POST /api/sendEmailCode`，JSON 入参 `{ "email": "name@example.com" }`
- `POST /api/emailRegister`，JSON 入参 `{ "email": "name@example.com", "code": "123456", "password": "Example123" }`

接口统一返回 `{ "success": true|false, "msg": "提示信息" }`。邮箱格式、60 秒发送间隔、5 分钟有效期、密码强度、重复邮箱和验证码均由后端校验。密码通过 bcrypt cost 12 加密，注册成功后验证码立即删除。

完整建表脚本位于 `sql/email-registration.sql`。服务启动时也会执行等价的 `CREATE TABLE IF NOT EXISTS`，Zeabur 首次部署无需手工建表。

相关文件：

- `config.js`：MySQL、QQ SMTP、端口和 CORS 集中配置
- `server.js`：Express + Next.js 统一服务入口
- `server/db.js`：mysql2 连接池与自动建表
- `server/email-auth-router.js`：发码和邮箱注册接口完整逻辑
- `sql/email-registration.sql`：可直接执行的两张表建表 SQL
- `.env.example`：本地与 Zeabur 环境变量模板

单独安装邮箱注册后端依赖：

```bash
npm install express mysql2 nodemailer cors bcrypt
npm install -D @types/express @types/cors @types/nodemailer @types/bcrypt
```

本地启动：

```bash
npm install
cp .env.example .env
npm run dev
```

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

邮箱注册服务还需要以下 Zeabur 环境变量：

```env
MYSQL_HOST=MySQL 服务内网地址
MYSQL_PORT=3306
MYSQL_USER=数据库用户名
MYSQL_PASSWORD=数据库密码
MYSQL_DATABASE=数据库名
MYSQL_SSL=false
QQ_EMAIL=发件 QQ 邮箱
QQ_EMAIL_AUTH_CODE=QQ 邮箱 SMTP 授权码
CORS_ORIGINS=https://你的域名.zeabur.app
```

QQ 邮箱需开启 SMTP 服务，授权码不是 QQ 登录密码。`config.js` 集中读取以上配置；真实凭据只能放在本地 `.env` 或 Zeabur 环境变量中。
