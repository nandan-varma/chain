import { useDocumentTitle } from "@/lib/use-document-title"

export function NotFoundPage() {
  useDocumentTitle("404 – Not Found · Chain Reaction")
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      <h1 className="text-4xl font-bold text-slate-900 mb-2">404 - Not Found</h1>
      <p className="text-slate-600">This page could not be found.</p>
    </div>
  )
}
