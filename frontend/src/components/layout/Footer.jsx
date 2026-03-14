import React from 'react'

export function Footer() {
  return (
    <footer className="bg-white border-t border-neutral-200 px-6 py-3 flex-shrink-0">
      <div className="flex items-center justify-between text-xs text-neutral-400">
        <span>© {new Date().getFullYear()} 3FPT — Fonds de Financement de la Formation Professionnelle et Technique</span>
        <span className="font-mono">v1.0.0</span>
      </div>
    </footer>
  )
}
