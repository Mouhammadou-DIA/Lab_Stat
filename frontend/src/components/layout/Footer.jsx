import React from 'react'
import { useTranslation } from 'react-i18next'

export function Footer() {
  const { t } = useTranslation()
  return (
    <footer className="bg-white border-t border-neutral-200 px-6 py-3 flex-shrink-0">
      <div className="flex items-center justify-between text-xs text-neutral-400">
        <span>© {new Date().getFullYear()} 3FPT — {t('footer.full_name')}</span>
        <span className="font-mono">v1.0.0</span>
      </div>
    </footer>
  )
}
