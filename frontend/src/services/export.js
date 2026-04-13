import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import * as XLSX from 'xlsx'

// ── Export Excel ──────────────────────────────────────────────────────
export function exportToExcel(data, filename = 'export_3fpt') {
  const ws = XLSX.utils.json_to_sheet(data)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Données')

  // Style des headers
  const range = XLSX.utils.decode_range(ws['!ref'])
  for (let C = range.s.c; C <= range.e.c; C++) {
    const addr = XLSX.utils.encode_cell({ r: 0, c: C })
    if (!ws[addr]) continue
    ws[addr].s = {
      font:      { bold: true, color: { rgb: 'FFFFFF' } },
      fill:      { fgColor: { rgb: '1a56db' } },
      alignment: { horizontal: 'center' },
    }
  }

  XLSX.writeFile(wb, `${filename}_${new Date().toISOString().slice(0, 10)}.xlsx`)
}

// ── Export PDF ────────────────────────────────────────────────────────
export function exportToPDF(columns, rows, title = 'Rapport 3FPT', filename = 'rapport_3fpt') {
  const doc = new jsPDF({ orientation: 'landscape' })

  // Header
  doc.setFillColor(26, 86, 219)
  doc.rect(0, 0, doc.internal.pageSize.width, 20, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text('Plateforme Décisionnelle 3FPT', 14, 13)

  // Titre
  doc.setTextColor(30, 41, 59)
  doc.setFontSize(11)
  doc.setFont('helvetica', 'normal')
  doc.text(title, 14, 30)

  // Date
  doc.setFontSize(9)
  doc.setTextColor(100, 116, 139)
  doc.text(`Généré le ${new Date().toLocaleDateString('fr-FR')}`, 14, 37)

  // Table
  autoTable(doc, {
    head:      [columns],
    body:      rows,
    startY:    42,
    styles:    { fontSize: 8, cellPadding: 3 },
    headStyles: {
      fillColor:  [26, 86, 219],
      textColor:  255,
      fontStyle:  'bold',
    },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { left: 14, right: 14 },
  })

  // Footer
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

// ── Export carte PNG ──────────────────────────────────────────────────
export async function exportMapToImage(element, filename = 'carte_3fpt') {
  if (!element) return
  const html2canvas = (await import('html2canvas')).default
  const canvas = await html2canvas(element, {
    allowTaint:      true,
    useCORS:         true,
    backgroundColor: '#FAF8F5',
    scale:           2,
    logging:         false,
  })
  const link = document.createElement('a')
  link.download = `${filename}_${new Date().toISOString().slice(0, 10)}.png`
  link.href = canvas.toDataURL('image/png')
  link.click()
}

// ── Export carte PDF ──────────────────────────────────────────────────
export async function exportMapToPDF(element, title = 'Carte 3FPT', filename = 'carte_3fpt') {
  if (!element) return
  const html2canvas = (await import('html2canvas')).default
  const canvas = await html2canvas(element, {
    allowTaint:      true,
    useCORS:         true,
    backgroundColor: '#FAF8F5',
    scale:           2,
    logging:         false,
  })

  const imgData   = canvas.toDataURL('image/png')
  const doc       = new jsPDF({ orientation: 'landscape' })
  const pageW     = doc.internal.pageSize.width
  const pageH     = doc.internal.pageSize.height

  // Header bleu
  doc.setFillColor(26, 86, 219)
  doc.rect(0, 0, pageW, 20, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text('Plateforme Décisionnelle 3FPT', 14, 13)

  // Titre
  doc.setTextColor(30, 41, 59)
  doc.setFontSize(11)
  doc.setFont('helvetica', 'normal')
  doc.text(title, 14, 30)

  // Date
  doc.setFontSize(9)
  doc.setTextColor(100, 116, 139)
  doc.text(`Généré le ${new Date().toLocaleDateString('fr-FR')}`, 14, 37)

  // Image carte
  const imgW = pageW - 28
  const imgH = Math.min((canvas.height / canvas.width) * imgW, pageH - 55)
  doc.addImage(imgData, 'PNG', 14, 42, imgW, imgH)

  // Footer
  doc.setFontSize(8)
  doc.setTextColor(148, 163, 184)
  doc.text(`Page 1 / 1 — 3FPT Sénégal`, pageW / 2, pageH - 8, { align: 'center' })

  doc.save(`${filename}_${new Date().toISOString().slice(0, 10)}.pdf`)
}
