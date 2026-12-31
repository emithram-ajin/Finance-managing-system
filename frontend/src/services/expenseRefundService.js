import api, { toApiError } from './api'

export const getExpenseRefunds = async () => {
  try {
    const response = await api.get('/api/expense-refunds')
    return response.data?.refunds || []
  } catch (error) {
    console.error('Error fetching expense refunds:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to load expense refunds.')
  }
}

export const getExpenseRefundById = async (id) => {
  try {
    const response = await api.get(`/api/expense-refunds/${id}`)
    return response.data?.refund || null
  } catch (error) {
    console.error('Error fetching expense refund:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to load expense refund.')
  }
}

export const createExpenseRefund = async (payload) => {
  try {
    const response = await api.post('/api/expense-refunds', payload)
    return response.data?.refund || null
  } catch (error) {
    console.error('Error creating expense refund:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to save expense refund.')
  }
}

export const updateExpenseRefund = async (id, payload) => {
  try {
    const response = await api.patch(`/api/expense-refunds/${id}`, payload)
    return response.data?.refund || null
  } catch (error) {
    console.error('Error updating expense refund:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to update expense refund.')
  }
}

export const deleteExpenseRefund = async (id) => {
  try {
    const response = await api.delete(`/api/expense-refunds/${id}`)
    return response.data
  } catch (error) {
    console.error('Error deleting expense refund:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to delete expense refund.')
  }
}
