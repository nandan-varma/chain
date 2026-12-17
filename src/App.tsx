import { createBrowserRouter, RouterProvider } from "react-router"
import { ErrorBoundary } from "@/components/error-boundary"
import { RootLayout } from "@/components/root-layout"

const router = createBrowserRouter([
  {
    Component: RootLayout,
    children: [
      {
        index: true,
        lazy: async () => ({
          Component: (await import("@/pages/HomePage")).HomePage,
        }),
      },
      {
        path: "chain/:slug",
        lazy: async () => ({
          Component: (await import("@/pages/GamePage")).GamePage,
        }),
      },
      {
        path: "*",
        lazy: async () => ({
          Component: (await import("@/pages/NotFoundPage")).NotFoundPage,
        }),
      },
    ],
  },
])

export function App() {
  return (
    <ErrorBoundary>
      <RouterProvider router={router} />
    </ErrorBoundary>
  )
}
