/// <reference types="vite/client" />
import { hydrate } from "react-dom/client";
import { RouterProvider, createBrowserRouter } from "react-router";
import { routes } from "react-router:routes";

if (typeof document !== "undefined") {
  const router = createBrowserRouter(routes, {
    future: {
      v7_fetcherPersist: true,
      v7_normalizeFormMethod: true,
      v7_partialHydration: true,
      v7_relativeSplatPath: true,
      v7_skipActionErrorRevalidation: true,
    },
  });

  hydrate(
    document.getElementById("app")!,
    <RouterProvider router={router} />,
  );
}
