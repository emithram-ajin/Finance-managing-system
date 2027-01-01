import api, { toApiError } from './api'

export const getDailyBalanceSheet = async (date) => {
  try {
    const response = await api.get('/api/balance-sheet', {
      params: date ? { date } : undefined,
    })
    return response.data
  } catch (error) {
    console.error('Error loading balance sheet:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to load balance sheet.')
  }
}

export const closeBalanceSheetDay = async ({ date, note = '' }) => {
  try {
    const response = await api.post('/api/balance-sheet/close', { date, note })
    return response.data?.closeout || null
  } catch (error) {
    console.error('Error closing day:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to close this day.')
  }
}

export const reopenBalanceSheetDay = async ({ date, reason = '' }) => {
  try {
    const response = await api.post('/api/balance-sheet/reopen', { date, reason })
    return response.data?.closeout || null
  } catch (error) {
    console.error('Error reopening day:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to reopen this day.')
  }
}
