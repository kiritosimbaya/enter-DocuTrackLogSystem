import AppLayout from "./components/layout/AppLayout";
import DocumentsPage from "./pages/documents";
import SettingsPage from "./pages/settings";
import NotFound from "./pages/NotFound";

export const routers = [
  {
    path: "/",
    element: <AppLayout />,
    children: [
      {
        path: "/",
        name: "documents",
        element: <DocumentsPage />,
      },
      {
        path: "/settings",
        name: "settings",
        element: <SettingsPage />,
      },
    ],
  },
  /* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */
  {
    path: "*",
    name: "404",
    element: <NotFound />,
  },
];

declare global {
  interface Window {
    __routers__: typeof routers;
  }
}

window.__routers__ = routers;
