import api, { toApiError } from './api'

export const getCompanySettings = async () => {
  try {
    const response = await api.get('/api/company-settings')
    return response.data?.settings || null
  } catch (error) {
    console.error('Error fetching company settings:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to load company settings.')
  }
}

export const updateCompanySettings = async (settings) => {
  try {
    const response = await api.put('/api/company-settings', settings)
    return response.data?.settings || null
  } catch (error) {
    console.error('Error saving company settings:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to save company settings.')
  }
}
