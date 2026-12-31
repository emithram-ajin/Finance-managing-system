import { useMemo } from 'react'
import { CATALOG_CONFIG } from '../../config/catalogConfig'
import { CatalogRecordsPage } from '../../components/catalog/CatalogRecordsPage'
import {
  adjustProductStock,
  createProduct,
  deleteProduct,
  getProducts,
  toggleProductStatus,
  updateProduct,
} from '../../services/productService'

export function ProductsPage() {
  const apiAdapter = useMemo(
    () => ({
      list: getProducts,
      create: createProduct,
      update: updateProduct,
      remove: deleteProduct,
      adjustStock: adjustProductStock,
      toggleStatus: toggleProductStatus,
    }),
    []
  )

  return (
    <CatalogRecordsPage
      key="products"
      config={CATALOG_CONFIG.products}
      apiAdapter={apiAdapter}
    />
  )
}
