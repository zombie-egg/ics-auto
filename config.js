function databaseUrlConfig() {
  if (!process.env.DATABASE_URL) return {};
  const url = new URL(process.env.DATABASE_URL);
  return {
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.replace(/^\//, "")),
  };
}

const databaseUrl = databaseUrlConfig();

const config = {
  port: Number(process.env.PORT || 3000),
  mysql: {
    host: process.env.MYSQL_HOST || databaseUrl.host || "127.0.0.1",
    port: Number(process.env.MYSQL_PORT || databaseUrl.port || 3306),
    user: process.env.MYSQL_USER || databaseUrl.user || "root",
    password: process.env.MYSQL_PASSWORD || databaseUrl.password || "",
    database: process.env.MYSQL_DATABASE || databaseUrl.database || "ics_auto",
    ssl: process.env.MYSQL_SSL === "true" ? { rejectUnauthorized: false } : undefined,
  },
  email: {
    host: "smtp.qq.com",
    port: 465,
    secure: true,
    user: process.env.QQ_EMAIL || "",
    authorizationCode: process.env.QQ_EMAIL_AUTH_CODE || "",
  },
  corsOrigins: (process.env.CORS_ORIGINS || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
};

function validateEmailRegistrationConfig() {
  if (!config.mysql.host || !config.mysql.user || !config.mysql.database) {
    throw new Error("MySQL configuration is incomplete");
  }
}

module.exports = { config, validateEmailRegistrationConfig };
