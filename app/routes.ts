import { route } from "@react-router/dev/routes";

export default [
  route("/", "routes/_index.tsx"),
  route("alerts", "routes/alerts.tsx"),
  route("review", "routes/review.tsx"),
  route("comments", "routes/comments.tsx"),
];
