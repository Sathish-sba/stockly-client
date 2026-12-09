export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-1 px-3 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>Stockly · Store inventory</p>
        <p>© {new Date().getFullYear()} Inventory Management</p>
      </div>
    </footer>
  )
}
