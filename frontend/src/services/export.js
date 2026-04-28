import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import * as XLSX from 'xlsx'
import i18n from '../i18n'

// ── Export Excel ──────────────────────────────────────────────────────
export function exportToExcel(data, filename = 'export_3fpt') {
  const ws = XLSX.utils.json_to_sheet(data)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, i18n.t('export.sheet_data'))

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
export function exportToPDF(columns, rows, title = i18n.t('export.default_report'), filename = 'rapport_3fpt') {
  const doc = new jsPDF({ orientation: 'landscape' })

  doc.setFillColor(12, 29, 58)
  doc.rect(0, 0, doc.internal.pageSize.width, 20, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text(i18n.t('export.header_title'), 14, 13)

  doc.setTextColor(30, 41, 59)
  doc.setFontSize(11)
  doc.setFont('helvetica', 'normal')
  doc.text(title, 14, 30)

  doc.setFontSize(9)
  doc.setTextColor(100, 116, 139)
  const dateLocale = i18n.language?.startsWith('fr') ? 'fr-FR' : 'en-US'
  doc.text(i18n.t('export.generated_on', { date: new Date().toLocaleDateString(dateLocale) }), 14, 37)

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
      i18n.t('export.page_footer', { current: i, total: pageCount }),
      doc.internal.pageSize.width / 2,
      doc.internal.pageSize.height - 8,
      { align: 'center' }
    )
  }

  doc.save(`${filename}_${new Date().toISOString().slice(0, 10)}.pdf`)
}
