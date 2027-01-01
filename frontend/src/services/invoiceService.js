import api, { toApiError } from './api'

export const getInvoices = async () => {
  try {
    const response = await api.get('/api/invoices')
    return response.data?.invoices || []
  } catch (error) {
    console.error('Error fetching invoices:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to load invoices.')
  }
}

export const createInvoice = async (payload) => {
  try {
    const response = await api.post('/api/invoices', payload)
    return response.data?.invoice || null
  } catch (error) {
    console.error('Error creating invoice:', error.response?.data || error.message)
    throw toApiError(error, 'Failed to generate invoice.')
  }
}

export const updateInvoice = async (id, payload) => {
  try {
    const response = await api.put(`/api/invoices/${id}`, payload)
    return response.data?.invoice || null
  } catch (error) {
    console.error('Error updating invoice:', error.response?.data || error.message)
    throw toApiError(error, 'Failed to update invoice.')
  }
}

export const deleteInvoice = async (id) => {
  try {
    const response = await api.delete(`/api/invoices/${id}`)
    return response.data
  } catch (error) {
    console.error('Error deleting invoice:', error.response?.data || error.message)
    throw toApiError(error, 'Failed to delete invoice.')
  }
}

