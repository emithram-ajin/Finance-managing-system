import api, { toApiError } from './api'

// Fetch all prepared quotations from GET /api/quotations
export const getQuotations = async () => {
  try {
    const response = await api.get('/api/quotations')
    return response.data?.quotations || []
  } catch (error) {
    console.error('Error fetching quotations:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to load quotations.')
  }
}

// Create a new standard quotation via POST /api/quotations
export const createQuotation = async (payload) => {
  try {
    const response = await api.post('/api/quotations', payload)
    return response.data?.quotation || null
  } catch (error) {
    console.error('Error creating quotation:', error.response?.data || error.message)
    throw toApiError(error, 'Failed to prepare quotation.')
  }
}

// Update an existing quotation via PUT /api/quotations/:id
export const updateQuotation = async (id, payload) => {
  try {
    const response = await api.put(`/api/quotations/${id}`, payload)
    return response.data?.quotation || null
  } catch (error) {
    console.error('Error updating quotation:', error.response?.data || error.message)
    throw toApiError(error, 'Failed to update quotation.')
  }
}

// Delete a quotation via DELETE /api/quotations/:id
export const deleteQuotation = async (id) => {
  try {
    const response = await api.delete(`/api/quotations/${id}`)
    return response.data
  } catch (error) {
    console.error('Error deleting quotation:', error.response?.data || error.message)
    throw toApiError(error, 'Failed to delete quotation.')
  }
}
