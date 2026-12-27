import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("welcome", "routes/landing.tsx"),
  route("login", "routes/login.tsx"),
  route("forgot-password", "routes/forgot-password.tsx"),
  route("reset-password", "routes/reset-password.tsx"),
  route("/app", "routes/layout.tsx", [
    index("routes/dashboard.tsx"),
    route("balance", "routes/balance.tsx"),
    route("sales", "routes/sales.tsx"),
    route("other-income", "routes/other-income.tsx"),
    route("expenses", "routes/expenses.tsx"),
    route("plantings", "routes/plantings.tsx"),
    route("plantings/:id", "routes/planting-detail.tsx"),
    route("vegetables", "routes/vegetables.tsx"),
    route("reports", "routes/reports.tsx"),
    route("school-years", "routes/school-years.tsx"),
    route("signatures", "routes/signatures.tsx"),
    route("settings", "routes/settings.tsx"),
  ]),
] satisfies RouteConfig;
