import React from 'react'
import { useTranslation } from 'react-i18next'
import { Filter, RotateCcw } from 'lucide-react'
import clsx from 'clsx'

export function FilterBar({ children, onReset, activeCount = 0 }) {
  const { t } = useTranslation()

  return (
    <div className="card p-4 mb-6">
      <div className="flex items-center gap-2 mb-3">
        <Filter size={15} className="text-neutral-400" />
        <span className="text-sm font-medium text-neutral-600">{t('common.filter')}</span>
        {activeCount > 0 && (
          <span className="badge badge-blue">{activeCount} actif{activeCount > 1 ? 's' : ''}</span>
        )}
        {activeCount > 0 && (
          <button
            onClick={onReset}
            className="ml-auto flex items-center gap-1 text-xs text-neutral-400 hover:text-neutral-600 transition-colors"
          >
            <RotateCcw size={12} />
            {t('common.reset')}
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-3">
        {children}
      </div>
    </div>
  )
}

export function FilterSelect({ label, value, onChange, options = [], placeholder }) {
  return (
    <div className="flex flex-col gap-1 min-w-[160px]">
      {label && <label className="text-xs font-medium text-neutral-500">{label}</label>}
      <select
        className="select text-sm"
        value={value || ''}
        onChange={(e) => onChange(e.target.value || null)}
      >
        <option value="">{placeholder || '— Tous —'}</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  )
}

export function FilterSearch({ label, value, onChange, placeholder }) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col gap-1 min-w-[200px]">
      {label && <label className="text-xs font-medium text-neutral-500">{label}</label>}
      <input
        type="text"
        className="input text-sm"
        value={value || ''}
        onChange={(e) => onChange(e.target.value || null)}
        placeholder={placeholder || t('common.search')}
      />
    </div>
  )
}
