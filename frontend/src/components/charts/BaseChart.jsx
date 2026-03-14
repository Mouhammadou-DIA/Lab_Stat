import React from 'react'
import ReactECharts from 'echarts-for-react'
import { ChartSkeleton } from '../ui/Skeleton'

// Palette couleurs 3FPT
export const PALETTE = [
  '#1a56db', '#f59e0b', '#10b981', '#6366f1',
  '#ec4899', '#0ea5e9', '#f97316', '#14b8a6',
]

export function BaseChart({ options, height = '320px', loading = false, title }) {
  const merged = {
    textStyle:  { fontFamily: 'IBM Plex Sans, sans-serif', fontSize: 12 },
    color:      PALETTE,
    tooltip: {
      trigger:          'item',
      backgroundColor:  'rgba(255,255,255,0.97)',
      borderColor:      '#e2e8f0',
      borderWidth:      1,
      textStyle:        { color: '#1e293b', fontSize: 12 },
      extraCssText:     'box-shadow:0 4px 12px rgba(0,0,0,0.08);border-radius:8px;',
    },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    ...options,
  }

  if (loading) return <ChartSkeleton />

  return (
    <div className="card p-5">
      {title && <h3 className="text-sm font-semibold text-neutral-700 mb-4">{title}</h3>}
      <ReactECharts
        option={merged}
        style={{ height, width: '100%' }}
        notMerge
        lazyUpdate
      />
    </div>
  )
}
