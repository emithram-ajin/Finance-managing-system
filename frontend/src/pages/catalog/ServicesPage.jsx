import { CATALOG_CONFIG } from '../../config/catalogConfig'
import { CatalogRecordsPage } from '../../components/catalog/CatalogRecordsPage'

export function ServicesPage() {
  return <CatalogRecordsPage key="services" config={CATALOG_CONFIG.services} />
}
