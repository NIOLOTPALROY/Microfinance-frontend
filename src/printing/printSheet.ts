import { notifyError } from '@/services/notifications'
import letterheadUrl from './letterhead.pdf?url'
import printStyles from './letterhead.css?inline'

type PrintSheetOptions = {
  title: string
  reference: string
  date?: string
  content: HTMLElement | string
}

const dateFormat = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'long',
  timeZone: 'Asia/Kolkata',
})

async function renderLetterhead() {
  const { getDocument, GlobalWorkerOptions } = await import('pdfjs-dist')
  GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()
  const task = getDocument({ url: letterheadUrl })
  try {
    const page = await (await task.promise).getPage(1)
    const viewport = page.getViewport({ scale: 4 })
    const canvas = document.createElement('canvas')
    canvas.width = Math.ceil(viewport.width)
    canvas.height = Math.ceil(viewport.height)
    await page.render({ canvas, viewport }).promise

    // Replace only the PDF's blank reference and date row, 50–63 mm from the top.
    const ctx = canvas.getContext('2d')!
    const mm = canvas.height / 297
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 50 * mm, canvas.width, 13 * mm)
    // Chrome only paints a fixed canvas on page one. An image repeats on every sheet.
    return canvas.toDataURL()
  } finally {
    await task.destroy()
  }
}

let letterheadImage: string | undefined
let preparing = false
let printFrame: HTMLIFrameElement | undefined

export async function printSheet({ title, reference, date, content }: PrintSheetOptions) {
  if (preparing) return
  preparing = true
  try {
    const source = typeof content === 'string' ? document.querySelector(content) : content
    if (!source) throw new Error('Missing print content')
    // Snapshot the selected record before the asynchronous PDF load.
    const copy = source.cloneNode(true) as HTMLElement
    copy.querySelectorAll('th button').forEach(button => button.replaceWith(button.textContent ?? ''))
    copy.querySelectorAll('button, dialog, input, select, textarea, svg').forEach(node => node.remove())

    letterheadImage ??= await renderLetterhead()
    printFrame?.remove()
    const frame = document.createElement('iframe')
    printFrame = frame
    frame.title = title
    frame.tabIndex = -1
    frame.setAttribute('aria-hidden', 'true')
    frame.style.cssText = 'position:fixed;left:-220mm;top:0;width:210mm;height:297mm;border:0;pointer-events:none'
    document.body.append(frame)

    const doc = frame.contentDocument!
    doc.title = title
    doc.documentElement.lang = 'en'
    const style = doc.createElement('style')
    style.textContent = printStyles
    doc.head.append(style)

    const letterhead = doc.createElement('img')
    letterhead.alt = ''
    letterhead.src = letterheadImage
    const meta = doc.createElement('header')
    const ref = doc.createElement('span')
    ref.textContent = 'Ref. No.: ' + reference
    const issued = doc.createElement('span')
    const sheetDate = date ? new Date(date) : new Date()
    issued.textContent = 'Date: ' + (Number.isNaN(sheetDate.getTime()) ? date : dateFormat.format(sheetDate))
    meta.append(ref, issued)
    const main = doc.createElement('main')
    main.append(copy)
    doc.body.append(letterhead, meta, main)
    await Promise.all([letterhead.decode(), doc.fonts.ready])

    const win = frame.contentWindow!
    win.addEventListener('afterprint', () => frame.remove(), { once: true })
    win.print()
  } catch {
    printFrame?.remove()
    notifyError('Could not prepare the letterhead for printing. Please try again.')
  } finally {
    preparing = false
  }
}
