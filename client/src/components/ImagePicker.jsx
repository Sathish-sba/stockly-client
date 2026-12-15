import { productImages } from '../lib/productImages'

export default function ImagePicker({ value, onChange, disabled = false }) {
  return (
    <div className="grid max-h-48 grid-cols-4 gap-2 overflow-y-auto rounded-md border border-slate-200 p-2 sm:grid-cols-6">
      {Object.entries(productImages).map(([key, url]) => (
        <button type="button" key={key}
          onClick={() => onChange(key)}
          disabled={disabled}
          title={key.replace(/_/g, ' ')}
          className={`flex min-h-16 items-center rounded-md border p-1 disabled:cursor-not-allowed disabled:opacity-50 ${
            value === key ? 'border-indigo-600 ring-2 ring-indigo-200' : 'border-slate-200 hover:border-slate-400'
          }`}>
          <img src={url} alt={key} className="h-12 w-full object-contain" />
        </button>
      ))}
    </div>
  )
}