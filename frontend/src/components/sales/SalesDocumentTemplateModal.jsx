import { useEffect, useRef, useState } from 'react'
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { CloseModalIcon, DownloadIcon } from '../catalog/CatalogIcons'
import { BrandLogoIcon } from '../layout/Icons'
import { formatINR } from '../../utils/formatters'

function formatDisplayDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

// jsPDF's built-in Helvetica font lacks the Unicode ₹ glyph (U+20B9), so use "INR" for PDF text
function formatPdfCurrency(amount) {
  const numeric = Number(amount || 0)
  return `INR ${numeric.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

// Rasterizes the inline SVG brand logo onto an offscreen canvas so jsPDF can embed it as PNG
async function svgElementToPngDataUrl(svgElement) {
  if (!svgElement) return null
  const serializer = new XMLSerializer()
  const svgString = serializer.serializeToString(svgElement)
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' })
  const url = URL.createObjectURL(blob)

  try {
    const img = await new Promise((resolve, reject) => {
      const image = new Image()
      image.onload = () => resolve(image)
      image.onerror = reject
      image.src = url
    })
    const canvas = document.createElement('canvas')
    canvas.width = 128
    canvas.height = 128
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    ctx.drawImage(img, 0, 0, 128, 128)
    return canvas.toDataURL('image/png')
  } finally {
    URL.revokeObjectURL(url)
  }
}

/**
 * Shared A4-ready Quotation & Invoice Template modal with Esta brand logo and PDF download.
 */
export function SalesDocumentTemplateModal({
  variant = 'quotation',
  documentData,
  companySettings,
  onClose,
}) {
  const [isDownloading, setIsDownloading] = useState(false)
  const logoContainerRef = useRef(null)

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  if (!documentData) return null

  const isInvoice = variant === 'invoice'

  const companyName =
    companySettings?.companyName ||
    companySettings?.legalBusinessName ||
    'Esta Accounts Manager'
  const legalName = companySettings?.legalBusinessName || ''
  const companyAddress = [
    companySettings?.businessAddress,
    companySettings?.stateUt,
    companySettings?.pinCode,
  ]
    .filter(Boolean)
    .join(', ')

  const docNumber = isInvoice
    ? documentData.invoiceNumber || 'DRAFT'
    : documentData.quotationNumber || 'DRAFT'

  const badgeLabel = isInvoice
    ? 'TAX INVOICE'
    : documentData.mode === 'detailed'
      ? 'DETAILED PROPOSAL'
      : 'QUOTATION'

  const toolbarEyebrow = isInvoice ? 'Invoice Template' : 'Quotation Template'
  const billToTitle = isInvoice ? 'Invoice For' : 'Quotation For'
  const dateLabel = isInvoice ? 'Issue date' : 'Date'
  const primaryDate = isInvoice
    ? documentData.issueDate || documentData.createdAt
    : documentData.createdAt
  const secondaryDateLabel = isInvoice ? 'Due date' : 'Valid until'
  const secondaryDate = isInvoice ? documentData.dueDate : documentData.validUntil

  const rawItems = Array.isArray(documentData.lineItems) ? documentData.lineItems : []
  const fallbackAmount = Number(documentData.amount ?? documentData.total ?? 0)
  const lineItems =
    rawItems.length > 0
      ? rawItems
      : isInvoice
        ? [
            {
              description: `Invoice ${docNumber}`,
              hsnCode: '—',
              qty: 1,
              unit: 'unit',
              rate: fallbackAmount,
              taxRate: 0,
              taxAmount: 0,
              lineTotal: fallbackAmount,
            },
          ]
        : []

  const computedSubtotal =
    typeof documentData.subtotal === 'number'
      ? documentData.subtotal
      : rawItems.length > 0
        ? rawItems.reduce(
            (sum, item) => sum + Number(item.qty || 0) * Number(item.rate || 0),
            0,
          )
        : fallbackAmount

  const computedTaxTotal =
    typeof documentData.taxTotal === 'number'
      ? documentData.taxTotal
      : rawItems.reduce((sum, item) => sum + Number(item.taxAmount || 0), 0)

  const computedTotal =
    typeof documentData.total === 'number'
      ? documentData.total
      : typeof documentData.amount === 'number' && rawItems.length === 0
        ? documentData.amount
        : computedSubtotal + computedTaxTotal

  const notesText =
    documentData.notes ||
    (isInvoice
      ? 'Thank you for your business. Please settle payment by the due date.'
      : 'Prices quoted are subject to availability. This is a quotation only; no invoice or payment has been recorded.')

  const footerNotice = isInvoice
    ? 'This is a computer-generated invoice.'
    : 'This is a computer-generated quotation.'

  const handleDownloadPdf = async () => {
    if (isDownloading) return
    setIsDownloading(true)

    try {
      const doc = new jsPDF({ unit: 'pt', format: 'a4' })
      const pageWidth = doc.internal.pageSize.getWidth()
      const margin = 40
      let leftY = 44

      const svgEl = logoContainerRef.current?.querySelector('svg')
      try {
        const logoDataUrl = await svgElementToPngDataUrl(svgEl)
        if (logoDataUrl) {
          doc.addImage(logoDataUrl, 'PNG', margin, 40, 34, 34)
        }
      } catch {
        // Continue PDF generation even if canvas rasterization fails
      }

      const textStartX = margin + 44
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(16)
      doc.setTextColor(15, 23, 42)
      doc.text(companyName, textStartX, leftY + 12)
      leftY += 26

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(9.5)
      doc.setTextColor(71, 85, 105)
      if (legalName && legalName !== companyName) {
        doc.text(legalName, textStartX, leftY)
        leftY += 13
      }
      if (companyAddress) {
        const addrLines = doc.splitTextToSize(companyAddress, 240)
        doc.text(addrLines, textStartX, leftY)
        leftY += addrLines.length * 12
      }
      const contactMeta = [
        companySettings?.phone ? `Phone: ${companySettings.phone}` : '',
        companySettings?.businessEmail ? `Email: ${companySettings.businessEmail}` : '',
        companySettings?.gstin ? `GSTIN: ${companySettings.gstin}` : '',
        companySettings?.pan ? `PAN: ${companySettings.pan}` : '',
      ]
        .filter(Boolean)
        .join('  |  ')
      if (contactMeta) {
        const metaLines = doc.splitTextToSize(contactMeta, 260)
        doc.text(metaLines, textStartX, leftY)
        leftY += metaLines.length * 12
      }

      const rightX = pageWidth - margin
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(10)
      doc.setTextColor(15, 118, 110)
      doc.text(badgeLabel, rightX, 50, { align: 'right' })

      doc.setFontSize(14)
      doc.setTextColor(15, 23, 42)
      doc.text(docNumber, rightX, 68, { align: 'right' })

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(9.5)
      doc.setTextColor(71, 85, 105)
      let rightY = 84
      if (!isInvoice && documentData.mode === 'detailed' && documentData.proposalTitle) {
        doc.setFont('helvetica', 'bold')
        doc.text(documentData.proposalTitle, rightX, rightY, { align: 'right' })
        doc.setFont('helvetica', 'normal')
        rightY += 13
      }
      doc.text(`${dateLabel}: ${formatDisplayDate(primaryDate)}`, rightX, rightY, {
        align: 'right',
      })
      rightY += 13
      if (secondaryDate) {
        doc.text(
          `${secondaryDateLabel}: ${formatDisplayDate(secondaryDate)}`,
          rightX,
          rightY,
          { align: 'right' },
        )
        rightY += 13
      }
      if (isInvoice && documentData.status) {
        doc.text(`Status: ${String(documentData.status).toUpperCase()}`, rightX, rightY, {
          align: 'right',
        })
        rightY += 13
      }
      doc.text(`Prepared by: ${documentData.preparedBy || 'Staff'}`, rightX, rightY, {
        align: 'right',
      })

      const headerBottom = Math.max(leftY, rightY) + 14
      doc.setDrawColor(15, 118, 110)
      doc.setLineWidth(1.5)
      doc.line(margin, headerBottom, pageWidth - margin, headerBottom)

      const boxTop = headerBottom + 16
      const boxWidth = pageWidth - margin * 2
      doc.setFillColor(248, 251, 251)
      doc.setDrawColor(227, 236, 235)
      doc.setLineWidth(0.75)
      doc.roundedRect(margin, boxTop, boxWidth, 66, 6, 6, 'FD')

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(8.5)
      doc.setTextColor(15, 118, 110)
      doc.text(billToTitle.toUpperCase(), margin + 14, boxTop + 18)

      doc.setFontSize(11.5)
      doc.setTextColor(15, 23, 42)
      doc.text(documentData.customerName || 'Walk-in Customer', margin + 14, boxTop + 34)

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(9.5)
      doc.setTextColor(71, 85, 105)
      const custSub = [
        documentData.customerContact ? `Contact: ${documentData.customerContact}` : '',
        documentData.customerGstin ? `GSTIN: ${documentData.customerGstin}` : '',
      ]
        .filter(Boolean)
        .join('   |   ')
      if (custSub) {
        doc.text(custSub, margin + 14, boxTop + 49)
      }

      if (documentData.customerAddress) {
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(8.5)
        doc.setTextColor(100, 116, 139)
        doc.text('BILLING ADDRESS', margin + boxWidth / 2, boxTop + 18)
        doc.setFont('helvetica', 'normal')
        doc.setFontSize(9.5)
        doc.setTextColor(51, 65, 85)
        const custAddrLines = doc.splitTextToSize(
          documentData.customerAddress,
          boxWidth / 2 - 20,
        )
        doc.text(custAddrLines, margin + boxWidth / 2, boxTop + 34)
      }

      autoTable(doc, {
        startY: boxTop + 82,
        margin: { left: margin, right: margin },
        head: [['#', 'Item / Description', 'HSN', 'Qty', 'Rate', 'GST', 'Amount']],
        body: lineItems.map((item, idx) => [
          String(idx + 1),
          item.description || '—',
          item.hsnCode || '—',
          `${item.qty} ${item.unit || 'pcs'}`,
          formatPdfCurrency(item.rate),
          item.taxRate ? `${item.taxRate}%` : '0%',
          formatPdfCurrency(item.lineTotal),
        ]),
        theme: 'grid',
        headStyles: {
          fillColor: [245, 251, 252],
          textColor: [18, 79, 93],
          fontStyle: 'bold',
          fontSize: 9,
          lineColor: [216, 231, 234],
        },
        bodyStyles: {
          textColor: [15, 23, 42],
          fontSize: 9.5,
          lineColor: [227, 236, 235],
        },
        columnStyles: {
          0: { cellWidth: 26 },
          3: { halign: 'right' },
          4: { halign: 'right' },
          5: { halign: 'right' },
          6: { halign: 'right', fontStyle: 'bold' },
        },
      })

      const afterTableY = (doc.lastAutoTable?.finalY || boxTop + 140) + 22

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(8.5)
      doc.setTextColor(15, 118, 110)
      doc.text('NOTES & TERMS', margin, afterTableY)

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(9.5)
      doc.setTextColor(71, 85, 105)
      const noteLines = doc.splitTextToSize(notesText, 270)
      doc.text(noteLines, margin, afterTableY + 15)

      const summaryWidth = 210
      const summaryX = pageWidth - margin - summaryWidth
      doc.setFillColor(248, 251, 251)
      doc.setDrawColor(227, 236, 235)
      doc.roundedRect(summaryX, afterTableY - 8, summaryWidth, 74, 6, 6, 'FD')

      doc.setFontSize(9.5)
      doc.setTextColor(71, 85, 105)
      doc.text('Subtotal', summaryX + 12, afterTableY + 12)
      doc.text(formatPdfCurrency(computedSubtotal), pageWidth - margin - 12, afterTableY + 12, {
        align: 'right',
      })
      doc.text('Total GST', summaryX + 12, afterTableY + 30)
      doc.text(formatPdfCurrency(computedTaxTotal), pageWidth - margin - 12, afterTableY + 30, {
        align: 'right',
      })

      doc.setDrawColor(216, 231, 234)
      doc.line(summaryX + 12, afterTableY + 40, pageWidth - margin - 12, afterTableY + 40)

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(11)
      doc.setTextColor(15, 23, 42)
      doc.text('Grand Total', summaryX + 12, afterTableY + 56)
      doc.setTextColor(15, 118, 110)
      doc.text(formatPdfCurrency(computedTotal), pageWidth - margin - 12, afterTableY + 56, {
        align: 'right',
      })

      const footerY = Math.max(afterTableY + noteLines.length * 12 + 30, afterTableY + 95)
      doc.setDrawColor(226, 232, 240)
      doc.line(margin, footerY, pageWidth - margin, footerY)

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(9)
      doc.setTextColor(100, 116, 139)
      doc.text(footerNotice, margin, footerY + 20)

      doc.setFont('helvetica', 'bold')
      doc.setTextColor(30, 41, 59)
      doc.text(`For ${companyName}`, rightX, footerY + 20, { align: 'right' })
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8.5)
      doc.setTextColor(100, 116, 139)
      doc.text('Authorized Signatory', rightX, footerY + 44, { align: 'right' })

      const safeFilename = (docNumber || variant).replace(/[^a-zA-Z0-9_-]/g, '-')
      doc.save(`${safeFilename}.pdf`)
    } finally {
      setIsDownloading(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sales-document-template-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-[860px] flex-col overflow-hidden rounded-[18px] border border-[#d8e7ea] bg-white shadow-[0_24px_60px_rgba(15,23,42,0.22)]">
        {/* Top toolbar */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#d8e7ea] bg-[#f5fbfc] px-5 py-3.5">
          <div>
            <p className="m-0 text-[11px] font-bold uppercase tracking-[0.08em] text-[#0f766e]">
              {toolbarEyebrow}
            </p>
            <h2
              id="sales-document-template-title"
              className="m-0 text-[17px] font-bold text-slate-900"
            >
              {docNumber}
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={isDownloading}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#0f766e] bg-[linear-gradient(135deg,#90d5d0,#67bdb7)] px-4 py-2 text-[13px] font-semibold text-[#0b2e2c] transition-[filter] hover:brightness-97 disabled:cursor-not-allowed disabled:opacity-60"
              onClick={handleDownloadPdf}
            >
              <DownloadIcon />
              <span>{isDownloading ? 'Generating PDF...' : 'Download PDF'}</span>
            </button>
            <button
              type="button"
              className="inline-flex cursor-pointer items-center justify-center rounded-[9px] border border-transparent bg-transparent p-1.5 text-[#124f5d] transition-colors hover:border-[#cfe3e6] hover:bg-[#e6f3f5] hover:text-slate-900"
              onClick={onClose}
              aria-label={`Close ${variant} template`}
            >
              <CloseModalIcon />
            </button>
          </div>
        </div>

        {/* Printable A4 Sheet */}
        <div className="overflow-y-auto bg-slate-100/70 p-4 sm:p-6">
          <article className="mx-auto rounded-xl border border-slate-200 bg-white p-6 text-slate-900 shadow-sm sm:p-8">
            {/* Header: Logo, Company & Document Metadata */}
            <header className="flex flex-wrap items-start justify-between gap-6 border-b-2 border-[#0f766e] pb-5">
              <div className="flex items-start gap-3.5">
                <span
                  ref={logoContainerRef}
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#b5e6db] bg-gradient-to-br from-[#f3fefb] to-[#c9f6ec] shadow-2xs"
                >
                  <BrandLogoIcon size={32} />
                </span>
                <div>
                  <h3 className="m-0 text-[22px] font-bold tracking-tight text-slate-900">
                    {companyName}
                  </h3>
                  {legalName && legalName !== companyName && (
                    <p className="m-0 mt-0.5 text-[12.5px] font-medium text-slate-600">
                      {legalName}
                    </p>
                  )}
                  {companyAddress && (
                    <p className="m-0 mt-1.5 max-w-[340px] text-[12.5px] leading-relaxed text-slate-600">
                      {companyAddress}
                    </p>
                  )}
                  <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-0.5 text-[12px] text-slate-600">
                    {companySettings?.phone && <span>Phone: {companySettings.phone}</span>}
                    {companySettings?.businessEmail && (
                      <span>Email: {companySettings.businessEmail}</span>
                    )}
                    {companySettings?.gstin && <span>GSTIN: {companySettings.gstin}</span>}
                    {companySettings?.pan && <span>PAN: {companySettings.pan}</span>}
                  </div>
                </div>
              </div>

              <div className="text-left sm:text-right">
                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <span className="inline-block rounded-full bg-[#edf7f6] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.1em] text-[#0f766e]">
                    {badgeLabel}
                  </span>
                  {isInvoice && documentData.status && (
                    <span className="inline-block rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-700">
                      {documentData.status}
                    </span>
                  )}
                </div>
                <p className="m-0 mt-2 text-[17px] font-bold text-slate-900">{docNumber}</p>
                {!isInvoice && documentData.mode === 'detailed' && documentData.proposalTitle && (
                  <p className="m-0 mt-0.5 text-[13px] font-semibold text-slate-800">
                    {documentData.proposalTitle}
                  </p>
                )}
                <p className="m-0 mt-1 text-[12.5px] text-slate-600">
                  {dateLabel}: <strong>{formatDisplayDate(primaryDate)}</strong>
                </p>
                {secondaryDate && (
                  <p className="m-0 mt-0.5 text-[12.5px] text-slate-600">
                    {secondaryDateLabel}: <strong>{formatDisplayDate(secondaryDate)}</strong>
                  </p>
                )}
                <p className="m-0 mt-0.5 text-[12px] text-slate-500">
                  Prepared by: {documentData.preparedBy || 'Staff'}
                </p>
              </div>
            </header>

            {/* Bill To */}
            <section className="mt-5 grid gap-4 rounded-xl border border-[#e3eceb] bg-[#f8fbfb] p-4 sm:grid-cols-2">
              <div>
                <p className="m-0 text-[11px] font-bold uppercase tracking-[0.08em] text-[#0f766e]">
                  {billToTitle}
                </p>
                <p className="m-0 mt-1 text-[15px] font-bold text-slate-900">
                  {documentData.customerName || 'Walk-in Customer'}
                </p>
                {documentData.customerContact && (
                  <p className="m-0 mt-0.5 text-[12.5px] text-slate-600">
                    Contact: {documentData.customerContact}
                  </p>
                )}
                {documentData.customerGstin && (
                  <p className="m-0 mt-0.5 text-[12.5px] text-slate-600">
                    GSTIN: {documentData.customerGstin}
                  </p>
                )}
              </div>

              <div>
                {documentData.customerAddress && (
                  <>
                    <p className="m-0 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
                      Billing Address
                    </p>
                    <p className="m-0 mt-1 text-[12.5px] leading-relaxed text-slate-700">
                      {documentData.customerAddress}
                    </p>
                  </>
                )}
              </div>
            </section>

            {/* Line Items Table */}
            <div className="mt-6 overflow-x-auto">
              <table className="w-full border-collapse text-[13px]">
                <thead>
                  <tr className="border-b border-[#d8e7ea] bg-[#f5fbfc] text-left text-[11.5px] font-bold uppercase tracking-[0.04em] text-[#124f5d]">
                    <th className="px-3 py-2.5">#</th>
                    <th className="px-3 py-2.5">Item / Description</th>
                    <th className="px-3 py-2.5">HSN</th>
                    <th className="px-3 py-2.5 text-right">Qty</th>
                    <th className="px-3 py-2.5 text-right">Rate</th>
                    <th className="px-3 py-2.5 text-right">GST</th>
                    <th className="px-3 py-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {lineItems.map((item, idx) => (
                    <tr key={`${item.description}-${idx}`} className="border-b border-[#e3eceb]">
                      <td className="px-3 py-3 text-slate-500">{idx + 1}</td>
                      <td className="px-3 py-3 font-semibold text-slate-900">
                        {item.description}
                      </td>
                      <td className="px-3 py-3 text-slate-600">{item.hsnCode || '—'}</td>
                      <td className="px-3 py-3 text-right text-slate-700">
                        {item.qty} {item.unit || 'pcs'}
                      </td>
                      <td className="px-3 py-3 text-right text-slate-700">
                        {formatINR(item.rate)}
                      </td>
                      <td className="px-3 py-3 text-right text-slate-600">
                        {item.taxRate ? `${item.taxRate}%` : '0%'}
                      </td>
                      <td className="px-3 py-3 text-right font-semibold text-slate-900">
                        {formatINR(item.lineTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals & Notes */}
            <div className="mt-6 flex flex-col justify-between gap-6 sm:flex-row">
              <div className="flex-1">
                <p className="m-0 text-[11px] font-bold uppercase tracking-[0.08em] text-[#0f766e]">
                  Notes & Terms
                </p>
                <p className="m-0 mt-1.5 whitespace-pre-line text-[12.5px] leading-relaxed text-slate-600">
                  {notesText}
                </p>
              </div>

              <div className="w-full max-w-[280px] rounded-xl border border-[#e3eceb] bg-[#f8fbfb] p-4 text-[13px]">
                <div className="flex items-center justify-between py-1 text-slate-600">
                  <span>Subtotal</span>
                  <span>{formatINR(computedSubtotal)}</span>
                </div>
                <div className="flex items-center justify-between py-1 text-slate-600">
                  <span>Total GST</span>
                  <span>{formatINR(computedTaxTotal)}</span>
                </div>
                <div className="mt-2 flex items-center justify-between border-t border-[#d8e7ea] pt-2.5 text-[15px] font-bold text-slate-900">
                  <span>Grand Total</span>
                  <span className="text-[#0f766e]">{formatINR(computedTotal)}</span>
                </div>
              </div>
            </div>

            {/* Signatory Footer */}
            <footer className="mt-10 flex items-end justify-between border-t border-slate-200 pt-5 text-[12px] text-slate-500">
              <span>{footerNotice}</span>
              <div className="text-right">
                <p className="m-0 font-semibold text-slate-800">For {companyName}</p>
                <p className="m-0 mt-5 text-[11px] text-slate-500">Authorized Signatory</p>
              </div>
            </footer>
          </article>
        </div>
      </div>
    </div>
  )
}

