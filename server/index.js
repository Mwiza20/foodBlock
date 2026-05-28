require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { connect } = require("./db");

const authRoutes = require("./routes/auth");
const profileRoutes = require("./routes/profiles");
const donationRoutes = require("./routes/donations");
const notificationRoutes = require("./routes/notifications");

const PORT = Number(process.env.PORT) || 4000;
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/foodbridge";
const CORS_ORIGIN = process.env.CORS_ORIGIN || "http://127.0.0.1:5173";

async function main() {
  const conn = await connect(MONGO_URI);
  console.log(`[db] connected to ${conn.host}:${conn.port}/${conn.name}`);

  const app = express();
  app.use(cors({ origin: CORS_ORIGIN.split(",").map((s) => s.trim()), credentials: true }));
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req, res) =>
    res.json({ ok: true, mongo: conn.readyState === 1, time: new Date().toISOString() })
  );

  app.use("/api/auth", authRoutes);
  app.use("/api/profiles", profileRoutes);
  app.use("/api/donations", donationRoutes);
  app.use("/api/notifications", notificationRoutes);

  app.use((err, _req, res, _next) => {
    console.error("[err]", err);
    res.status(500).json({ error: err.message || "Server error" });
  });

  app.listen(PORT, () => console.log(`[api] http://127.0.0.1:${PORT}`));
}

main().catch((e) => {
  console.error("Fatal:", e);
  process.exit(1);
});
