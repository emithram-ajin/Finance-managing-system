import api, { toApiError } from './api'

export const loginUser = async (credentials) => {
  try {
    const response = await api.post('/api/auth/login', credentials)
    return response.data
  } catch (error) {
    console.error('Error signing in:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to sign in. Please try again.')
  }
}

export const getCurrentUser = async () => {
  try {
    const response = await api.get('/api/auth/me')
    return response.data
  } catch (error) {
    throw toApiError(error, 'Unable to verify session.')
  }
}

export const logoutUser = async () => {
  try {
    await api.post('/api/auth/logout')
  } catch (error) {
    console.error('Error signing out:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to sign out.')
  }
}
