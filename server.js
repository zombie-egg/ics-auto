const { loadEnvConfig } = require("@next/env");
loadEnvConfig(process.cwd());

const next = require("next");
const express = require("express");
const cors = require("cors");

const { config, validateEmailRegistrationConfig } = require("./config");
const { ensureEmailAuthSchema } = require("./server/db");
const emailAuthRouter = require("./server/email-auth-router");

const dev = process.env.NODE_ENV !== "production";
const nextApp = next({ dev });
const handle = nextApp.getRequestHandler();

function isAllowedOrigin(origin) {
  if (!origin) return true;
  if (config.corsOrigins.includes(origin)) return true;

  try {
    const url = new URL(origin);
    return url.protocol === "https:" && (url.hostname === "zeabur.app" || url.hostname.endsWith(".zeabur.app"));
  } catch {
    return false;
  }
}

async function start() {
  validateEmailRegistrationConfig();
  await ensureEmailAuthSchema();
  await nextApp.prepare();

  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use(cors({
    origin(origin, callback) {
      const allowed = isAllowedOrigin(origin);
      if (allowed) return callback(null, true);
      const error = new Error("CORS origin is not allowed");
      error.status = 403;
      return callback(error);
    },
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Locale"],
    credentials: true,
  }));
  app.use(express.json({ limit: "100kb" }));

  app.use("/api", emailAuthRouter);
  app.use((request, response) => handle(request, response));

  app.use((error, _request, response, _next) => {
    console.error("Express request failed", error);
    response.status(error.status || 500).json({ success: false, msg: error.status === 403 ? "不允许的跨域来源" : "服务器内部错误" });
  });

  app.listen(config.port, "0.0.0.0", () => {
    console.info(`ICS Auto listening on port ${config.port}`);
  });
}

start().catch((error) => {
  console.error("Failed to start ICS Auto", error);
  process.exit(1);
});
