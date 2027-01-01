import { useMemo } from 'react'
import { CATALOG_CONFIG } from '../../config/catalogConfig'
import { CatalogRecordsPage } from '../../components/catalog/CatalogRecordsPage'
import {
  createService,
  deleteService,
  getServices,
  toggleServiceStatus,
  updateService,
} from '../../services/serviceCatalogService'

export function ServicesPage() {
  const apiAdapter = useMemo(
    () => ({
      list: getServices,
      create: createService,
      update: updateService,
      remove: deleteService,
      toggleStatus: toggleServiceStatus,
    }),
    []
  )

  return (
    <CatalogRecordsPage
      key="services"
      config={CATALOG_CONFIG.services}
      apiAdapter={apiAdapter}
    />
  )
}
