import { jsPDF } from 'jspdf'

async function drawLogo(pdf, image, margin) {
  if (!image) return 0
  try {
    await image.decode()
    const scale = 40 / Math.max(image.naturalWidth, image.naturalHeight)
    const w = image.naturalWidth * scale
    const h = image.naturalHeight * scale
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(w * 4))
    canvas.height = Math.max(1, Math.round(h * 4))
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
    pdf.addImage(canvas.toDataURL('image/png'), 'PNG', margin + (40 - w) / 2, 38 - h / 2, w, h)
    return 50
  } catch {
    // Keep the timetable available if the school logo cannot be decoded.
    return 0
  }
}

export async function downloadSchedule(table, label, schoolName, image) {
  const pdf = new jsPDF({ orientation: 'landscape', format: 'a4', unit: 'pt' })
  const margin = 24
  const width = pdf.internal.pageSize.getWidth() - 2 * margin
  const offset = await drawLogo(pdf, image, margin)
  const tableTop = schoolName || offset ? 72 : 56
  const height = pdf.internal.pageSize.getHeight() - margin - tableTop
  const title = 'Emploi du temps - ' + label
  pdf.setTextColor('#193653').setFont('helvetica', 'bold').setFontSize(16)
  function heading(text, size, baseline) {
    pdf.setFontSize(size)
    pdf.setFontSize(size * Math.min(1, (width - offset) / pdf.getTextWidth(text)))
    pdf.text(text, margin + offset, baseline)
  }
  if (schoolName) heading(schoolName, 17, 33)
  heading(title, schoolName ? 13 : 16, schoolName ? 54 : 42)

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
  const y = [tableTop]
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
