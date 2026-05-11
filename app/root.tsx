import {
  type HeadersFunction,
  type LoaderFunctionArgs,
  type MetaFunction,
} from "react-router";
import {
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  data,
  useLoaderData,
  useNavigation,
} from "react-router";

import "~/tailwind.css";
import { getCurrentUser } from "~/lib/auth.server";
import type { UserWithRole } from "~/lib/auth.server";
import { Layout } from "~/components/Layout";
import { ToastContainer } from "~/components/Toast";

export const links = () => [];

export const meta: MetaFunction = () => [
  { title: "模具厂领料系统" },
  { name: "description", content: "模具厂领料单据电子化与损耗监控系统" },
];

export const headers: HeadersFunction = () => ({
  "Cache-Control": "no-store, must-revalidate",
});

export async function loader({ request }: LoaderFunctionArgs) {
  const user = await getCurrentUser(request);
  return data({ user });
}

export default function App() {
  const { user } = useLoaderData<typeof loader>() as { user: UserWithRole | null };
  const navigation = useNavigation();
  const isLoading = navigation.state === "loading";

  return (
    <html lang="zh-CN">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body>
        {isLoading && (
          <div className="fixed top-0 left-0 right-0 h-1 bg-blue-100 z-50">
            <div className="h-full bg-blue-600 animate-pulse w-1/3" />
          </div>
        )}
        <Layout user={user}>
          <Outlet />
        </Layout>
        <ToastContainer />
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}
