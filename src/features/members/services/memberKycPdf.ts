import { PDFDocument, PageSizes, StandardFonts, rgb } from 'pdf-lib'

const [width, height] = PageSizes.A4
const margin = 30
const bodyWidth = width - 2 * margin
const gutter = 16
const column = (bodyWidth - gutter) / 2
const right = margin + column + gutter
const gap = 12
const rowHeight = 42
const fieldHeight = 20
const labelHeight = 13
const headerBottom = margin + 36
const footerTop = height - margin - 20
const navy = rgb(0.045, 0.19, 0.43)
const ink = rgb(0.09, 0.16, 0.26)
const muted = rgb(0.26, 0.31, 0.38)
const lineColor = rgb(0.55, 0.62, 0.71)
const tint = rgb(0.96, 0.975, 0.99)
const white = rgb(1, 1, 1)

export async function downloadMemberKyc(memberId: string) {
  const doc = await PDFDocument.create()
  const regular = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)
  const generated = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Kolkata' })
  const company = 'AM DOOR TO DOOR MICRO FOUNDATION'
  doc.setTitle(`KYC Form · ${memberId}`)
  doc.setAuthor(company)
  let page = doc.addPage(PageSizes.A4)

  // Use top-down A4 coordinates throughout the two pages.
  function text(value: string, x: number, top: number, size = 8.5, font = regular, color = ink) {
    page.drawText(value, { x, y: height - top - size, size, font, color })
  }
  function center(value: string, x: number, top: number, w: number, size: number, font = regular, color = ink) {
    text(value, x + (w - font.widthOfTextAtSize(value, size)) / 2, top, size, font, color)
  }
  function box(x: number, top: number, w: number, h: number, fill = white, border = lineColor) {
    page.drawRectangle({ x, y: height - top - h, width: w, height: h, color: fill, borderColor: border, borderWidth: 0.55 })
  }
  function line(x: number, top: number, x2: number, bottom: number) {
    page.drawLine({ start: { x, y: height - top }, end: { x: x2, y: height - bottom }, thickness: 0.48, color: lineColor })
  }
  function frame(number: number) {
    box(margin, margin, bodyWidth, headerBottom - margin, navy, navy)
    text(company, margin + gap, margin + 11, 11, bold, white)
    const id = `MEMBER ID: ${memberId}`
    const tagWidth = bold.widthOfTextAtSize(id, 9) + 20
    const tagX = width - margin - gap - tagWidth
    box(tagX, margin + 8, tagWidth, 20, white, white)
    center(id, tagX, margin + 12, tagWidth, 9, bold, navy)

    line(margin, footerTop, width - margin, footerTop)
    const footerY = footerTop + 9
    text(`Member ID: ${memberId}`, margin, footerY, 8.5, regular, muted)
    center(`Page ${number} of 2`, margin, footerY, bodyWidth, 8.5, regular, muted)
    const stamp = `Generated: ${generated}`
    text(stamp, width - margin - regular.widthOfTextAtSize(stamp, 8.5), footerY, 8.5, regular, muted)
  }

  function section(number: number, label: string, top: number) {
    box(margin, top, bodyWidth, 22, navy, navy)
    box(margin + 4, top + 4, 14, 14, white, white)
    center(String(number), margin + 4, top + 5, 14, 9, bold, navy)
    text(label, margin + 25, top + 4, 10.5, bold, white)
    return top + 22
  }

  function field(x: number, top: number, label: string, count: number) {
    text(label, x, top, 9, regular, ink)
    const y = top + labelHeight
    const cell = column / count
    box(x, y, column, fieldHeight)
    for (let i = 1; i < count; i++) line(x + i * cell, y, x + i * cell, y + fieldHeight)
  }

  // Position both columns from the same baseline and return the next section's top.
  type Field = [label: string, cells: number]
  function fieldSection(number: number, title: string, top: number, rows: [Field, Field?][]) {
    const start = section(number, title, top) + 6
    rows.forEach(([first, second], index) => {
      const y = start + index * rowHeight
      field(margin, y, ...first)
      if (second) field(right, y, ...second)
    })
    return start + (rows.length - 1) * rowHeight + labelHeight + fieldHeight + gap
  }

  function writeLine(label: 'Name' | 'Date', x: number, y: number, w: number) {
    text(label, x, y, 9.5)
    line(x + 32, y + 11, x + w, y + 11)
  }

  frame(1)
  box(margin, headerBottom, bodyWidth, 36, tint, tint)
  center('KNOW YOUR MEMBER KYC', margin, headerBottom + 3, bodyWidth, 13, bold, navy)
  center('For individuals (please fill in BLOCK LETTERS)', margin, headerBottom + 20, bodyWidth, 8.5, regular, muted)

  const identificationTop = fieldSection(1, 'Personal Details', headerBottom + 36 + gap, [
    [['KYC No.', 14], ['Marital Status', 14]],
    [['Full Name', 30], ['Email', 30]],
    [['Father / Mother / Spouse', 30], ['Phone Number', 15]],
    [['Date of Birth (DDMMYYYY)', 8], ['Qualification', 14]],
    [['Nationality', 14], ['Gender', 15]],
  ])
  const addressTop = fieldSection(2, 'Identification Documents', identificationTop, [
    [['Aadhaar Number', 12], ['PAN Number', 10]],
    [['Voter ID', 14], ['Driving Licence No.', 16]],
    [['Passport Number', 14]],
  ])

  const addressLabel = section(3, 'Residential Address', addressTop) + 6
  text('Complete Address', margin, addressLabel, 9)
  const addressBox = addressLabel + labelHeight
  box(margin, addressBox, bodyWidth, 60)
  fieldSection(4, 'Nominee Details', addressBox + 60 + gap, [
    [['Nominee Name', 30], ['Nominee Aadhaar', 12]],
    [['Relation to Applicant', 15], ['Nominee PAN', 10]],
    [['Nominee DOB (DDMMYYYY)', 8], ['Nominee Phone', 15]],
  ])

  page = doc.addPage(PageSizes.A4)
  frame(2)
  const declarationTop = fieldSection(5, 'Account & Professional Details', headerBottom + gap, [
    [['Account Type', 15], ['Branch Code', 12]],
    [['CBO Name', 30], ['IFSC Code', 11]],
    [['Occupation', 18], ['Monthly Income', 10]],
  ])

  const declaration = section(6, 'Declaration', declarationTop) + gap
  box(margin, declaration, bodyWidth, 102, tint)
  page.drawText([
    'I declare that the details furnished above are true and correct to the best of my knowledge and belief.',
    'I undertake to inform AM Door To Door Micro Foundation of any changes to these details.',
    'I understand that I am responsible for the accuracy of the information provided.',
  ].join('\n'), {
    x: margin + gap, y: height - declaration - 22, size: 10, font: regular, color: ink, lineHeight: 16,
  })
  line(margin + gap, declaration + 67, width - margin - gap, declaration + 67)
  box(margin + gap, declaration + 79, 11, 11)
  text('I agree to receive product and service updates by phone, SMS or email (optional).', margin + gap + 18, declaration + 78, 9.5)

  const signatureTop = section(7, 'Signature & Photo', declaration + 102 + gap) + gap
  const photoWidth = 100
  const photoHeight = 128
  const signatureWidth = (bodyWidth - photoWidth - 2 * gutter) / 2
  const boxTop = signatureTop + 18
  const boxBottom = boxTop + photoHeight
  text('Photograph', margin, signatureTop, 10, bold)
  box(margin, boxTop, photoWidth, photoHeight)
  function signature(x: number, label: string) {
    text(label, x, signatureTop, 10, bold)
    box(x, boxTop, signatureWidth, photoHeight - 34)
    writeLine('Date', x, boxBottom - 11, signatureWidth)
  }
  signature(margin + photoWidth + gutter, 'Signature of Applicant')
  signature(width - margin - signatureWidth, 'Verified By (Official)')

  const office = boxBottom + 20
  const officeBottom = footerTop - 21
  box(margin, office, bodyWidth, officeBottom - office, tint)
  text('FOR OFFICE USE ONLY', margin + gap, office + 11, 10, bold, navy)
  line(margin + gap, office + 33, width - margin - gap, office + 33)
  text('Branch Manager Approval', margin + gap, office + 46, 10, bold)
  writeLine('Name', margin + gap, office + 88, column - gap)
  writeLine('Date', margin + gap, office + 130, column - gap)
  text('Signature & Stamp', right, office + 46, 10, bold)
  box(right, office + 66, column - gap, officeBottom - office - 66 - gap)

  const bytes = await doc.save()
  const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `KYC_Form_${memberId.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000)
}
