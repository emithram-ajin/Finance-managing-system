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

// Update an existing customer via PUT /api/customers/:id
export const updateCustomer = async (id, customerData) => {
  try {
    const response = await api.put(`/api/customers/${id}`, customerData)
    return response.data?.customer
  } catch (error) {
    console.error('Error updating customer:', error.response?.data || error.message)
    throw toApiError(error, 'Failed to update customer.')
  }
}

// Delete a customer via DELETE /api/customers/:id
export const deleteCustomer = async (id) => {
  try {
    const response = await api.delete(`/api/customers/${id}`)
    return response.data
  } catch (error) {
    console.error('Error deleting customer:', error.response?.data || error.message)
    throw toApiError(error, 'Failed to delete customer.')
  }
}
