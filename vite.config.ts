import { defineConfig } from "vite";
import solid from "solid-start/vite";
import node from "solid-start-node";

export default defineConfig({
  plugins: [solid({ adapter: node() })],
  resolve: {
    alias: {
      "~": "/src"
    }
  }
});
