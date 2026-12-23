import { CATALOG_CONFIG } from '../../config/catalogConfig'
import { CatalogRecordsPage } from '../../components/catalog/CatalogRecordsPage'

export function ProductsPage() {
  return <CatalogRecordsPage key="products" config={CATALOG_CONFIG.products} />
}
