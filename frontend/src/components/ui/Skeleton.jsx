import React from 'react'
import clsx from 'clsx'

export function Skeleton({ className, ...props }) {
  return <div className={clsx('skeleton', className)} {...props} />
}

export function KpiSkeleton() {
  return (
    <div className="card p-6">
      <Skeleton className="h-4 w-24 mb-3" />
      <Skeleton className="h-8 w-32 mb-2" />
      <Skeleton className="h-3 w-20" />
    </div>
  )
}

export function ChartSkeleton({ height = 'h-72' }) {
  return (
    <div className="card p-6">
      <Skeleton className="h-5 w-40 mb-4" />
      <Skeleton className={clsx(height, 'w-full')} />
    </div>
  )
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <div className="card overflow-hidden">
      <div className="p-4 border-b border-neutral-100">
        <Skeleton className="h-5 w-48" />
      </div>
      <div className="divide-y divide-neutral-100">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="p-4 flex gap-4">
            <Skeleton className="h-4 w-1/4" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-4 w-1/5" />
            <Skeleton className="h-4 w-1/6" />
          </div>
        ))}
      </div>
    </div>
  )
}
