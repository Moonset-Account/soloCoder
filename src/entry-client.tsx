// @refresh reload
import { mount, StartClient } from "@solidjs/start/client";
import "~/styles/global.css";

mount(() => <StartClient />, document.getElementById("app")!);
