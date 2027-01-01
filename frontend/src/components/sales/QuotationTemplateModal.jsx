import { SalesDocumentTemplateModal } from './SalesDocumentTemplateModal'

export function QuotationTemplateModal({ quotation, companySettings, onClose }) {
  return (
    <SalesDocumentTemplateModal
      variant="quotation"
      documentData={quotation}
      companySettings={companySettings}
      onClose={onClose}
    />
  )
}
