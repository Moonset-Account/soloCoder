import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/_index.tsx"),
  route("login", "routes/login.tsx"),
  route("logout", "routes/logout.ts"),
  route("inventory", "routes/inventory.tsx"),
  route("batches", "routes/batches.tsx"),
  route("stock-changes", "routes/stock-changes.tsx"),
  route("receipts", "routes/receipts.tsx"),
  route("alerts", "routes/alerts.tsx"),
  route("analytics", "routes/analytics.tsx"),
] satisfies RouteConfig;
