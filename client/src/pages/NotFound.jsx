import { SearchX } from 'lucide-react'
import { RouteLink as Link } from '../components/RouteLinks'

export default function NotFound({
  title = 'Page not found',
  message = "The page you're looking for doesn't exist or has moved.",
  backTo = '/',
  backLabel = 'Back to dashboard',
}) {
  return (
    <div className="flex flex-col items-center gap-3 py-24 text-center">
      <SearchX className="h-12 w-12 text-slate-400" />
      <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
      <p className="max-w-md text-sm text-slate-600">{message}</p>
      <Link
        to={backTo}
        className="mt-2 rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
      >
        {backLabel}
      </Link>
    </div>
  )
}
