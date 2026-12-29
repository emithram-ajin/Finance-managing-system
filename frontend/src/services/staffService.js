import api, { toApiError } from './api'

export const getAllStaff = async () => {
  try {
    const response = await api.get('/api/staff')
    return response.data
  } catch (error) {
    console.error('Error fetching staff:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to load staff directory.')
  }
}

export const onboardStaff = async (staffData) => {
  try {
    const response = await api.post('/api/staff', staffData)
    return response.data
  } catch (error) {
    console.error('Error onboarding staff:', error.response?.data || error.message)
    throw toApiError(error, 'Failed to onboard staff member.')
  }
}

export const updateStaffAccess = async (id, accessData) => {
  try {
    const response = await api.patch(`/api/staff/${id}`, accessData)
    return response.data
  } catch (error) {
    console.error('Error updating staff access:', error.response?.data || error.message)
    throw toApiError(error, 'Failed to save access settings.')
  }
}
