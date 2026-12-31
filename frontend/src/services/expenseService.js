import api, { toApiError } from './api'

export const getExpenses = async (params) => {
  try {
    const response = await api.get('/api/expenses', { params })
    return response.data?.expenses || []
  } catch (error) {
    console.error('Error fetching expenses:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to load expense records.')
  }
}

export const getExpenseById = async (id) => {
  try {
    const response = await api.get(`/api/expenses/${id}`)
    return response.data?.expense || null
  } catch (error) {
    console.error('Error fetching expense:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to load expense record.')
  }
}

export const createExpense = async (payload) => {
  try {
    const response = await api.post('/api/expenses', payload)
    return response.data?.expense || null
  } catch (error) {
    console.error('Error creating expense:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to save expense record.')
  }
}

export const updateExpense = async (id, payload) => {
  try {
    const response = await api.patch(`/api/expenses/${id}`, payload)
    return response.data?.expense || null
  } catch (error) {
    console.error('Error updating expense:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to update expense record.')
  }
}

export const deleteExpense = async (id) => {
  try {
    const response = await api.delete(`/api/expenses/${id}`)
    return response.data
  } catch (error) {
    console.error('Error deleting expense:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to delete expense record.')
  }
}
