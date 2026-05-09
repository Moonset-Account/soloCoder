import { StartClient } from "@tanstack/react-start";
import { createRouter } from "./router";
import ReactDOM from "react-dom/client";

const router = createRouter();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <StartClient router={router} />
);
