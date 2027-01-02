import api, { toApiError } from './api'

export const getPayrollEntries = async () => {
  try {
    const response = await api.get('/api/payroll')
    return response.data?.entries || []
  } catch (error) {
    console.error('Error fetching payroll entries:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to load payroll register.')
  }
}

export const createPayrollEntry = async (payload) => {
  try {
    const response = await api.post('/api/payroll', payload)
    return response.data?.entry || null
  } catch (error) {
    console.error('Error saving payroll entry:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to save payroll entry.')
  }
}

export const deletePayrollEntry = async (id) => {
  try {
    const response = await api.delete(`/api/payroll/${id}`)
    return response.data
  } catch (error) {
    console.error('Error deleting payroll entry:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to delete payroll entry.')
  }
}
