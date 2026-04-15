import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import * as XLSX from 'xlsx'

// ── Légende NEET par défaut ───────────────────────────────────────────
const NEET_LEGEND = [
  { color: '#166534', label: 'Faible (< 20%)' },
  { color: '#0D7490', label: 'Modéré (20–40%)' },
  { color: '#C04A12', label: 'Élevé (40–60%)' },
  { color: '#D42B48', label: 'Critique (≥ 60%)' },
]

// ── Export Excel ──────────────────────────────────────────────────────
export function exportToExcel(data, filename = 'export_3fpt') {
  const ws = XLSX.utils.json_to_sheet(data)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Données')

  const range = XLSX.utils.decode_range(ws['!ref'])
  for (let C = range.s.c; C <= range.e.c; C++) {
    const addr = XLSX.utils.encode_cell({ r: 0, c: C })
    if (!ws[addr]) continue
    ws[addr].s = {
      font:      { bold: true, color: { rgb: 'FFFFFF' } },
      fill:      { fgColor: { rgb: '0C1D3A' } },
      alignment: { horizontal: 'center' },
    }
  }

  XLSX.writeFile(wb, `${filename}_${new Date().toISOString().slice(0, 10)}.xlsx`)
}

// ── Export PDF (tableaux) ─────────────────────────────────────────────
export function exportToPDF(columns, rows, title = 'Rapport 3FPT', filename = 'rapport_3fpt') {
  const doc = new jsPDF({ orientation: 'landscape' })

  doc.setFillColor(12, 29, 58)
  doc.rect(0, 0, doc.internal.pageSize.width, 20, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text('Plateforme Décisionnelle 3FPT — Sénégal', 14, 13)

  doc.setTextColor(30, 41, 59)
  doc.setFontSize(11)
  doc.setFont('helvetica', 'normal')
  doc.text(title, 14, 30)

  doc.setFontSize(9)
  doc.setTextColor(100, 116, 139)
  doc.text(`Généré le ${new Date().toLocaleDateString('fr-FR')}`, 14, 37)

  autoTable(doc, {
    head:      [columns],
    body:      rows,
    startY:    42,
    styles:    { fontSize: 8, cellPadding: 3 },
    headStyles: {
      fillColor:  [12, 29, 58],
      textColor:  255,
      fontStyle:  'bold',
    },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { left: 14, right: 14 },
  })

  const pageCount = doc.internal.getNumberOfPages()
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    doc.setFontSize(8)
    doc.setTextColor(148, 163, 184)
    doc.text(
      `Page ${i} / ${pageCount} — 3FPT Sénégal`,
      doc.internal.pageSize.width / 2,
      doc.internal.pageSize.height - 8,
      { align: 'center' }
    )
  }

  doc.save(`${filename}_${new Date().toISOString().slice(0, 10)}.pdf`)
}

// ── Utilitaires internes ──────────────────────────────────────────────

function hexToRgb(hex) {
  const r = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  return r ? [parseInt(r[1], 16), parseInt(r[2], 16), parseInt(r[3], 16)] : [0, 0, 0]
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

async function captureElement(element) {
  if (!element) throw new Error('Élément introuvable')
  
  // Forcer Leaflet à recalculer les positions avant la capture
  const mapInstance = element._leaflet_id ? element : null
  if (window.L) {
    // Chercher l'instance Leaflet dans l'élément
    const maps = Object.values(window.L.Map._instances || {})
    const map = maps.find(m => m.getContainer() === element) 
      || maps.find(m => element.contains(m.getContainer()))
    if (map) {
      map.invalidateSize()
      // Attendre que les tuiles se rechargent
      await new Promise(resolve => setTimeout(resolve, 500))
    }
  }

  const html2canvas = (await import('html2canvas')).default
  const imgs = Array.from(element.querySelectorAll('img'))
  await Promise.allSettled(
    imgs.map(img =>
      img.complete
        ? Promise.resolve()
        : new Promise(resolve => { img.onload = resolve; img.onerror = resolve })
    )
  )
  
  // Attendre un frame de rendu supplémentaire
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  
  return html2canvas(element, {
    allowTaint:   false,
    useCORS:      true,
    backgroundColor: '#FAF8F5',
    scale:        2,
    logging:      false,
    imageTimeout: 20000,
    ignoreElements: el => el.classList?.contains('leaflet-control-zoom'),
    // Forcer html2canvas à utiliser le positionnement absolu
    scrollX: 0,
    scrollY: 0,
    windowWidth: element.scrollWidth,
    windowHeight: element.scrollHeight,
  })
}

// Construit un canvas enrichi : en-tête, stats, carte, légende, pied de page
function buildEnrichedCanvas(mapCanvas, options = {}) {
  const {
    title   = 'Carte 3FPT — Sénégal',
    context = '',
    stats   = [],
    legend  = NEET_LEGEND,
  } = options

  const W     = mapCanvas.width
  const sc    = W / 900           // facteur d'échelle (900 px = référence)
  const pad   = Math.round(24 * sc)
  const font  = `system-ui, -apple-system, sans-serif`

  // Hauteurs des zones
  const hHeader  = Math.round(52 * sc)
  const hTitle   = Math.round(46 * sc)
  const hContext = context ? Math.round(26 * sc) : 0
  const hStats   = stats.length ? Math.round(68 * sc) : 0
  const hGap     = Math.round(12 * sc)
  const hMap     = mapCanvas.height
  const hLegend  = legend.length ? Math.round(38 * sc) : 0
  const hFooter  = Math.round(32 * sc)

  const H = hHeader + hTitle + hContext + hStats + hGap + hMap + hGap + hLegend + hFooter

  const out = document.createElement('canvas')
  out.width  = W
  out.height = H
  const ctx  = out.getContext('2d')

  // Fond
  ctx.fillStyle = '#FAF8F5'
  ctx.fillRect(0, 0, W, H)

  let y = 0

  // ── En-tête navy ─────────────────────────────────────────────────────
  ctx.fillStyle = '#0C1D3A'
  ctx.fillRect(0, y, W, hHeader)
  // Bande accent terracotta (4 px)
  ctx.fillStyle = '#C04A12'
  ctx.fillRect(0, y + hHeader - Math.round(4 * sc), W, Math.round(4 * sc))
  ctx.fillStyle = '#FFFFFF'
  ctx.font      = `bold ${Math.round(15 * sc)}px ${font}`
  ctx.fillText('Plateforme Décisionnelle 3FPT', pad, y + Math.round(21 * sc))
  ctx.font      = `${Math.round(11 * sc)}px ${font}`
  ctx.fillStyle = 'rgba(255,255,255,0.65)'
  ctx.fillText('Sénégal — Analyse territoriale & emploi', pad, y + Math.round(38 * sc))
  // Date à droite
  const dateStr = `Généré le ${new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })}`
  ctx.textAlign = 'right'
  ctx.fillText(dateStr, W - pad, y + Math.round(38 * sc))
  ctx.textAlign = 'left'
  y += hHeader

  // ── Titre ────────────────────────────────────────────────────────────
  ctx.fillStyle = '#0C1D3A'
  ctx.font      = `bold ${Math.round(20 * sc)}px ${font}`
  ctx.fillText(title, pad, y + Math.round(30 * sc))
  y += hTitle

  // ── Contexte (filtre actif) ───────────────────────────────────────────
  if (context) {
    ctx.fillStyle = '#8A7668'
    ctx.font      = `${Math.round(11 * sc)}px ${font}`
    ctx.fillText(context, pad, y + Math.round(16 * sc))
    y += hContext
  }

  // ── Blocs statistiques ───────────────────────────────────────────────
  if (stats.length > 0) {
    const bW  = Math.round((W - pad * 2 - (stats.length - 1) * Math.round(8 * sc)) / stats.length)
    const bH  = Math.round(55 * sc)
    const bR  = Math.round(8 * sc)
    stats.forEach((s, i) => {
      const bx = pad + i * (bW + Math.round(8 * sc))
      const by = y + Math.round(6 * sc)
      // Fond
      ctx.fillStyle = '#F1F5F9'
      roundRect(ctx, bx, by, bW, bH, bR)
      ctx.fill()
      // Bordure haut colorée
      ctx.fillStyle = s.accent || '#0D7490'
      roundRect(ctx, bx, by, bW, Math.round(4 * sc), bR)
      ctx.fill()
      // Label
      ctx.fillStyle = '#8A7668'
      ctx.font      = `${Math.round(9 * sc)}px ${font}`
      ctx.textAlign = 'center'
      ctx.fillText((s.label || '').toUpperCase(), bx + bW / 2, by + Math.round(20 * sc))
      // Valeur
      ctx.fillStyle = '#0C1D3A'
      ctx.font      = `bold ${Math.round(18 * sc)}px ${font}`
      ctx.fillText(String(s.value ?? '—'), bx + bW / 2, by + Math.round(42 * sc))
      ctx.textAlign = 'left'
    })
    y += hStats
  }

  y += hGap

  // ── Image carte ──────────────────────────────────────────────────────
  ctx.drawImage(mapCanvas, 0, y)
  y += hMap + hGap

  // ── Légende ──────────────────────────────────────────────────────────
  if (legend.length > 0) {
    ctx.fillStyle = '#8A7668'
    ctx.font      = `bold ${Math.round(10 * sc)}px ${font}`
    ctx.fillText('Légende — Taux NEET :', pad, y + Math.round(20 * sc))
    let lx = pad + Math.round(130 * sc)
    legend.forEach(l => {
      ctx.fillStyle = l.color
      roundRect(ctx, lx, y + Math.round(9 * sc), Math.round(14 * sc), Math.round(14 * sc), Math.round(3 * sc))
      ctx.fill()
      ctx.fillStyle = '#3A2E24'
      ctx.font      = `${Math.round(10 * sc)}px ${font}`
      ctx.fillText(l.label, lx + Math.round(19 * sc), y + Math.round(20 * sc))
      lx += Math.round(19 * sc) + ctx.measureText(l.label).width + Math.round(18 * sc)
    })
    y += hLegend
  }

  // ── Pied de page ─────────────────────────────────────────────────────
  ctx.fillStyle = '#E2DDD5'
  ctx.fillRect(0, y, W, 1)
  ctx.fillStyle = '#A89A8C'
  ctx.font      = `${Math.round(9 * sc)}px ${font}`
  ctx.textAlign = 'center'
  ctx.fillText(
    `3FPT Sénégal — ${new Date().getFullYear()} — Données issues de la base nationale de formation professionnelle`,
    W / 2, y + Math.round(20 * sc)
  )

  return out
}

// ── Export carte PNG enrichie ─────────────────────────────────────────
export async function exportMapToImage(element, filename = 'carte_3fpt', options = {}) {
  try {
    const mapCanvas  = await captureElement(element)
    const richCanvas = buildEnrichedCanvas(mapCanvas, options)
    const link       = document.createElement('a')
    link.download    = `${filename}_${new Date().toISOString().slice(0, 10)}.png`
    link.href        = richCanvas.toDataURL('image/png')
    link.click()
  } catch (err) {
    console.error('Export carte PNG échoué :', err)
    alert('Export image impossible. Vérifiez votre connexion ou rechargez la page.')
  }
}

// ── Export carte PDF enrichi ──────────────────────────────────────────
export async function exportMapToPDF(element, filename = 'carte_3fpt', options = {}) {
  const {
    title   = 'Carte 3FPT — Sénégal',
    context = '',
    stats   = [],
    legend  = NEET_LEGEND,
  } = options

  try {
    const mapCanvas = await captureElement(element)
    const imgData   = mapCanvas.toDataURL('image/png')
    const doc       = new jsPDF({ orientation: 'landscape' })
    const pageW     = doc.internal.pageSize.width
    const pageH     = doc.internal.pageSize.height

    let y = 0

    // ── En-tête navy ───────────────────────────────────────────────────
    doc.setFillColor(12, 29, 58)
    doc.rect(0, 0, pageW, 22, 'F')
    // Bande accent terracotta
    doc.setFillColor(192, 74, 18)
    doc.rect(0, 20, pageW, 2, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(13)
    doc.setFont('helvetica', 'bold')
    doc.text('Plateforme Décisionnelle 3FPT — Sénégal', 14, 10)
    doc.setFontSize(8)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(200, 210, 230)
    doc.text('Analyse territoriale & emploi', 14, 17)
    const dateStr = `Généré le ${new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })}`
    doc.text(dateStr, pageW - 14, 17, { align: 'right' })
    y = 30

    // ── Titre ──────────────────────────────────────────────────────────
    doc.setTextColor(12, 29, 58)
    doc.setFontSize(14)
    doc.setFont('helvetica', 'bold')
    doc.text(title, 14, y)
    y += 6

    // ── Contexte ───────────────────────────────────────────────────────
    if (context) {
      doc.setFontSize(8)
      doc.setFont('helvetica', 'normal')
      doc.setTextColor(138, 118, 104)
      doc.text(context, 14, y)
      y += 5
    }
    y += 2

    // ── Blocs statistiques ─────────────────────────────────────────────
    if (stats.length > 0) {
      const bW = (pageW - 28) / stats.length
      const bH = 14
      stats.forEach((s, i) => {
        const bx = 14 + i * bW
        // Fond
        doc.setFillColor(241, 245, 249)
        doc.roundedRect(bx, y, bW - 2, bH, 2, 2, 'F')
        // Bande couleur haut
        const [r, g, b] = hexToRgb(s.accent || '#0D7490')
        doc.setFillColor(r, g, b)
        doc.roundedRect(bx, y, bW - 2, 2, 1, 1, 'F')
        // Label
        doc.setFontSize(6.5)
        doc.setFont('helvetica', 'normal')
        doc.setTextColor(138, 118, 104)
        doc.text((s.label || '').toUpperCase(), bx + (bW - 2) / 2, y + 6, { align: 'center' })
        // Valeur
        doc.setFontSize(10)
        doc.setFont('helvetica', 'bold')
        doc.setTextColor(12, 29, 58)
        doc.text(String(s.value ?? '—'), bx + (bW - 2) / 2, y + 12, { align: 'center' })
      })
      y += bH + 4
    }

    // ── Image carte ────────────────────────────────────────────────────
    const imgW = pageW - 28
    const imgH = Math.min((mapCanvas.height / mapCanvas.width) * imgW, pageH - y - 20)
    doc.addImage(imgData, 'PNG', 14, y, imgW, imgH)
    y += imgH + 3

    // ── Légende ────────────────────────────────────────────────────────
    if (legend.length > 0 && y < pageH - 16) {
      doc.setFontSize(7)
      doc.setFont('helvetica', 'bold')
      doc.setTextColor(138, 118, 104)
      doc.text('Légende — Taux NEET :', 14, y + 4)
      let lx = 14 + 38
      legend.forEach(l => {
        const [r, g, b] = hexToRgb(l.color)
        doc.setFillColor(r, g, b)
        doc.roundedRect(lx, y, 6, 5, 1, 1, 'F')
        doc.setTextColor(58, 46, 36)
        doc.setFont('helvetica', 'normal')
        doc.text(l.label, lx + 8, y + 4)
        lx += 8 + doc.getTextWidth(l.label) + 8
      })
      y += 8
    }

    // ── Pied de page ───────────────────────────────────────────────────
    doc.setDrawColor(226, 221, 213)
    doc.line(14, pageH - 10, pageW - 14, pageH - 10)
    doc.setFontSize(7)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(168, 154, 140)
    doc.text(
      `3FPT Sénégal — ${new Date().getFullYear()} — Données issues de la base nationale de formation professionnelle`,
      pageW / 2, pageH - 5, { align: 'center' }
    )

    doc.save(`${filename}_${new Date().toISOString().slice(0, 10)}.pdf`)
  } catch (err) {
    console.error('Export carte PDF échoué :', err)
    alert('Export PDF impossible. Vérifiez votre connexion ou rechargez la page.')
  }
}
