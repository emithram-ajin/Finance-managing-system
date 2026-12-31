import api, { toApiError } from './api'

// Fetch all customers from GET /api/customers
export const getCustomers = async () => {
  try {
    const response = await api.get('/api/customers')
    return response.data?.customers || []
  } catch (error) {
    console.error('Error fetching customers:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to load customers.')
  }
}

// Send Add Customer modal form data to POST /api/customers
export const createCustomer = async (customerData) => {
  try {
    const response = await api.post('/api/customers', customerData)
    return response.data?.customer
  } catch (error) {
    console.error('Error creating customer:', error.response?.data || error.message)
    throw toApiError(error, 'Failed to add customer.')
  }
}
