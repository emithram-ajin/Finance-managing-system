import api, { toApiError } from './api'

export const getBankAccounts = async () => {
  try {
    const response = await api.get('/api/bank-accounts')
    return response.data?.accounts || []
  } catch (error) {
    console.error('Error fetching bank accounts:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to load bank accounts.')
  }
}

export const createBankAccount = async ({ bankName, nickname }) => {
  try {
    const response = await api.post('/api/bank-accounts', { bankName, nickname })
    return response.data?.account || null
  } catch (error) {
    console.error('Error creating bank account:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to save bank account.')
  }
}

export const updateBankAccount = async (id, { bankName, nickname }) => {
  try {
    const response = await api.put(`/api/bank-accounts/${id}`, { bankName, nickname })
    return response.data?.account || null
  } catch (error) {
    console.error('Error updating bank account:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to update bank account.')
  }
}

export const deleteBankAccount = async (id) => {
  try {
    const response = await api.delete(`/api/bank-accounts/${id}`)
    return response.data
  } catch (error) {
    console.error('Error deleting bank account:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to delete bank account.')
  }
}
