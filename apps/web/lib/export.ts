"use client"

import html2canvas from "html2canvas-pro"
import { jsPDF } from "jspdf"

// Sheets are exported by rasterising the DOM node. That is why the templates
// are inline-styled at a fixed width — what you see is what gets captured.

const SCALE = 2

async function renderCanvas(node: HTMLElement): Promise<HTMLCanvasElement> {
  // Without this the capture can race the webfont and render Persian text in a
  // fallback face.
  if (document.fonts?.ready) await document.fonts.ready

  const width = node.offsetWidth
  const height = node.offsetHeight

  return html2canvas(node, {
    scale: SCALE,
    backgroundColor: "#ffffff",
    useCORS: true,
    logging: false,
    width,
    height,
    windowWidth: Math.max(width, 1024),
    windowHeight: Math.max(height, 768),
  })
}

// A4 portrait with the margin the PDF uses, expressed as the sheet's own
// aspect ratio so print PDF pages break where the printed sheet would.
const A4 = { width: 595.28, height: 841.89, margin: 24 }
const PAGE_RATIO = (A4.height - A4.margin * 2) / (A4.width - A4.margin * 2)

// Where a page may end, in canvas pixels: just above each table row, and the
// bottom of the sheet. Cutting elsewhere would slice through a line of text.
function breakCandidates(node: HTMLElement, canvasHeight: number): number[] {
  const top = node.getBoundingClientRect().top
  const points = Array.from(node.querySelectorAll("tr")).map(
    (tr) => Math.round((tr.getBoundingClientRect().top - top) * SCALE)
  )
  return [...new Set([...points, canvasHeight])].sort((a, b) => a - b)
}

// Slices a tall canvas into page-sized pieces, ending each page at the last
// row boundary that fits. A single row taller than a page is cut regardless.
function paginate(canvas: HTMLCanvasElement, node: HTMLElement): HTMLCanvasElement[] {
  const pageHeight = Math.floor(canvas.width * PAGE_RATIO)
  if (canvas.height <= pageHeight) return [canvas]

  const candidates = breakCandidates(node, canvas.height)
  const pages: HTMLCanvasElement[] = []
  let y = 0
  while (y < canvas.height) {
    const limit = y + pageHeight
    const fitting = candidates.filter((p) => p > y && p <= limit)
    const end = fitting.length ? fitting[fitting.length - 1]! : Math.min(limit, canvas.height)

    const page = document.createElement("canvas")
    page.width = canvas.width
    page.height = end - y
    const ctx = page.getContext("2d")!
    ctx.fillStyle = "#ffffff"
    ctx.fillRect(0, 0, page.width, page.height)
    ctx.drawImage(canvas, 0, y, canvas.width, end - y, 0, 0, canvas.width, end - y)
    pages.push(page)
    y = end
  }
  return pages
}

// The download buttons keep the whole sheet together: one PNG, and a PDF with
// a single page as tall as the sheet. Only printing breaks it into A4 pages.
export async function exportAsImage(node: HTMLElement, filename: string) {
  const canvas = await renderCanvas(node)
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png", 0.95)
  )
  if (!blob) throw new Error("could not encode image")
  triggerDownload(blob, `${filename}.png`)
}

// PDF pages top out at 14400pt; a sheet taller than that is shrunk to fit.
const PDF_MAX_SIDE = 14400

export async function exportAsPdf(node: HTMLElement, filename: string) {
  const canvas = await renderCanvas(node)

  let width = A4.width - A4.margin * 2
  let height = width * (canvas.height / canvas.width)
  const maxHeight = PDF_MAX_SIDE - A4.margin * 2
  if (height > maxHeight) {
    width *= maxHeight / height
    height = maxHeight
  }

  const pdf = new jsPDF({
    unit: "pt",
    format: [A4.width, height + A4.margin * 2],
    orientation: "portrait",
  })
  pdf.addImage(
    canvas.toDataURL("image/png"),
    "PNG",
    (A4.width - width) / 2,
    A4.margin,
    width,
    height
  )
  pdf.save(`${filename}.pdf`)
}

// Stands in for printing where there is no print dialog, so it breaks across
// A4 pages the way a printout would.
export async function exportAsPrintPdf(node: HTMLElement, filename: string) {
  const pdf = await buildPagedPdf(node)
  pdf.save(`${filename}.pdf`)
}

// The share sheet only opens straight from a tap: Safari rejects a share that
// comes after seconds of rendering. So the PDF is built ahead of time and the
// tap hands over a finished file.
export async function buildPdfFile(node: HTMLElement, filename: string): Promise<File> {
  const blob = (await buildPagedPdf(node)).output("blob")
  return new File([blob], `${filename}.pdf`, { type: "application/pdf" })
}

// Sends the file to the share sheet (WhatsApp, Mail, AirDrop…) where the
// browser can share files, and downloads it everywhere else, or when the
// browser refuses to share.
export async function shareFile(file: File) {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return
    } catch (err) {
      // Closing the share sheet is a choice, not a failure.
      if (err instanceof DOMException && err.name === "AbortError") return
      if (!(err instanceof DOMException && err.name === "NotAllowedError")) throw err
    }
  }
  triggerDownload(file, file.name)
}

async function buildPagedPdf(node: HTMLElement): Promise<jsPDF> {
  const pages = paginate(await renderCanvas(node), node)

  const pdf = new jsPDF({ unit: "pt", format: "a4", orientation: "portrait" })
  const width = A4.width - A4.margin * 2

  pages.forEach((page, i) => {
    if (i > 0) pdf.addPage()
    const height = width * (page.height / page.width)
    pdf.addImage(page.toDataURL("image/png"), "PNG", A4.margin, A4.margin, width, height)
  })

  return pdf
}

// An installed iOS app has no print dialog: window.print() is silently a
// no-op there. The PDF goes to the share sheet instead, where AirPrint lives.
export function canPrint(): boolean {
  const ua = navigator.userAgent
  const ios = /iPhone|iPad|iPod/.test(ua) || (ua.includes("Mac") && navigator.maxTouchPoints > 1)
  const standalone =
    (navigator as Navigator & { standalone?: boolean }).standalone === true ||
    window.matchMedia("(display-mode: standalone)").matches
  return !(ios && standalone)
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
