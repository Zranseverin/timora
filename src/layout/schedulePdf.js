import { jsPDF } from 'jspdf'

export function downloadSchedule(table, label) {
  const pdf = new jsPDF({ orientation: 'landscape', format: 'a4', unit: 'pt' })
  const margin = 24
  const width = pdf.internal.pageSize.getWidth() - 2 * margin
  const height = pdf.internal.pageSize.getHeight() - margin - 56
  const title = 'Emploi du temps - ' + label
  pdf.setTextColor('#193653').setFont('helvetica', 'bold').setFontSize(16)
  pdf.setFontSize(16 * Math.min(1, width / pdf.getTextWidth(title)))
  pdf.text(title, margin, 38)

  const rows = Array.from(table.rows)
  const columns = rows[0].cells.length
  const occupiedUntil = Array(columns).fill(0)
  const cells = []
  // Track merged periods so subsequent lessons stay in the right day.
  rows.forEach((row, index) => {
    let column = 0
    for (const cell of row.cells) {
      while (occupiedUntil[column] > index) column++
      const end = index + cell.rowSpan
      occupiedUntil.fill(end, column, column + cell.colSpan)
      const parts = Array.from(cell.querySelectorAll('.lesson, .science-part'))
      const content = parts.length ? parts.map(part => part.innerText).join('\n') : cell.innerText
      cells.push({ index, end, column, span: cell.colSpan, content, heading: cell.tagName === 'TH' || cell.colSpan > 1 })
      column += cell.colSpan
    }
  })

  const edge = col => col === 0 ? 0 : width * (0.13 + 0.87 * (col - 1) / (columns - 1))
  const heights = rows.map(() => 18)
  let size = 10
  for (; size >= 1; size -= 0.25) {
    heights.fill(1.8 * size)
    pdf.setFontSize(size)
    for (const cell of cells) {
      const { index, end, column, span, content, heading } = cell
      cell.width = edge(column + span) - edge(column)
      pdf.setFont('helvetica', heading ? 'bold' : 'normal')
      cell.lines = pdf.splitTextToSize(content, cell.width - size)
      const required = size * (0.8 + 1.2 * cell.lines.length)
      const available = heights.slice(index, end).reduce((a, b) => a + b, 0)
      for (let i = index; i < end; i++) heights[i] += Math.max(0, required - available) / (end - index)
    }
    if (heights.reduce((a, b) => a + b, 0) <= height) break
  }
  if (size < 1) throw new Error('Grille trop grande')
  const scale = height / heights.reduce((a, b) => a + b, 0)
  const y = [56]
  for (const h of heights) y.push(y.at(-1) + h * scale)
  pdf.setDrawColor('#a9bdcd').setLineWidth(0.6)
  for (const { index, end, column, width: w, heading, lines, content } of cells) {
    const x = margin + edge(column)
    const h = y[end] - y[index]
    pdf.setFillColor(!index ? '#193653' : heading ? '#deebf4' : content ? '#f3f8fc' : '#ffffff')
    pdf.rect(x, y[index], w, h, 'FD')
    pdf.setFont('helvetica', heading ? 'bold' : 'normal')
    pdf.setTextColor(index ? '#193653' : '#ffffff')
    pdf.text(lines, x + w / 2, y[index] + h / 2 + size * (0.32 - 0.6 * (lines.length - 1)),
      { align: 'center', lineHeightFactor: 1.2 })
  }
  pdf.save('emploi-du-temps-' + label.replace(/[^\p{L}\p{N}]+/gu, '-') + '.pdf')
}
