import { Outlet } from "react-router"

export function RootLayout() {
  return (
    <div className="relative flex min-h-screen flex-col">
      <div className="flex-1">
        <Outlet />
      </div>
    </div>
  )
}
