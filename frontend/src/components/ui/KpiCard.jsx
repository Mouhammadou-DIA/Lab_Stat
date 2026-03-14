import React from 'react'
import clsx from 'clsx'

export function KpiCard({ label, value, icon: Icon, color = 'blue', subtitle }) {
  const colors = {
    blue:   { bg: 'bg-blue-50',   text: 'text-blue-600',   icon: 'text-blue-500' },
    green:  { bg: 'bg-green-50',  text: 'text-green-600',  icon: 'text-green-500' },
    orange: { bg: 'bg-orange-50', text: 'text-orange-600', icon: 'text-orange-500' },
    purple: { bg: 'bg-purple-50', text: 'text-purple-600', icon: 'text-purple-500' },
    red:    { bg: 'bg-red-50',    text: 'text-red-600',    icon: 'text-red-500' },
  }
  const c = colors[color] || colors.blue

  return (
    <div className="card p-6 hover:shadow-card-hover transition-shadow duration-200">
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-neutral-500 uppercase tracking-wider truncate">
            {label}
          </p>
          <p className={clsx('text-3xl font-bold mt-2 font-mono', c.text)}>
            {value ?? '—'}
          </p>
          {subtitle && (
            <p className="text-xs text-neutral-400 mt-1">{subtitle}</p>
          )}
        </div>
        {Icon && (
          <div className={clsx('p-2.5 rounded-lg ml-4 flex-shrink-0', c.bg)}>
            <Icon size={20} className={c.icon} />
          </div>
        )}
      </div>
    </div>
  )
}
