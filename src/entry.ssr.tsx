/**
 * SSR 入口文件
 */
import type { RenderOptions } from "@builder.io/qwik/server";
import { render } from "@builder.io/qwik/server";
import { isDev } from "@builder.io/qwik";

// 你可以删除这个文件，如果你不使用 SSR
export default function (opts: RenderOptions) {
  return render(opts);
}
