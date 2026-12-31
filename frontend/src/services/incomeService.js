import api, { toApiError } from './api'

export const getIncomes = async (params) => {
  try {
    const response = await api.get('/api/incomes', { params })
    return response.data?.incomes || []
  } catch (error) {
    console.error('Error fetching incomes:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to load income records.')
  }
}

export const getIncomeById = async (id) => {
  try {
    const response = await api.get(`/api/incomes/${id}`)
    return response.data?.income || null
  } catch (error) {
    console.error('Error fetching income:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to load income record.')
  }
}

export const createIncome = async (payload) => {
  try {
    const response = await api.post('/api/incomes', payload)
    return response.data?.income || null
  } catch (error) {
    console.error('Error creating income:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to save income record.')
  }
}

export const updateIncome = async (id, payload) => {
  try {
    const response = await api.patch(`/api/incomes/${id}`, payload)
    return response.data?.income || null
  } catch (error) {
    console.error('Error updating income:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to update income record.')
  }
}

export const deleteIncome = async (id) => {
  try {
    const response = await api.delete(`/api/incomes/${id}`)
    return response.data
  } catch (error) {
    console.error('Error deleting income:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to delete income record.')
  }
}
