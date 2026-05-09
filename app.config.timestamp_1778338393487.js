// app.config.ts
import { defineConfig } from "@tanstack/react-start/config";
import react from "@vitejs/plugin-react";
var app_config_default = defineConfig({
  vite: {
    plugins: [react()]
  }
});
export {
  app_config_default as default
};
