import { SalesDocumentTemplateModal } from './SalesDocumentTemplateModal'

export function InvoiceTemplateModal({ invoice, companySettings, onClose }) {
  return (
    <SalesDocumentTemplateModal
      variant="invoice"
      documentData={invoice}
      companySettings={companySettings}
      onClose={onClose}
    />
  )
}

