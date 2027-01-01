import api, { toApiError } from './api'

export const getServices = async () => {
  try {
    const response = await api.get('/api/services')
    return response.data?.services || []
  } catch (error) {
    console.error('Error fetching services:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to load services.')
  }
}

export const createService = async (payload) => {
  try {
    const response = await api.post('/api/services', payload)
    return response.data?.service || null
  } catch (error) {
    console.error('Error creating service:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to create service.')
  }
}

export const updateService = async (id, payload) => {
  try {
    const response = await api.put(`/api/services/${id}`, payload)
    return response.data?.service || null
  } catch (error) {
    console.error('Error updating service:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to update service.')
  }
}

export const toggleServiceStatus = async (id, status) => {
  try {
    const response = await api.patch(`/api/services/${id}/status`, { status })
    return response.data?.service || null
  } catch (error) {
    console.error('Error updating service status:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to update service status.')
  }
}

export const deleteService = async (id) => {
  try {
    const response = await api.delete(`/api/services/${id}`)
    return response.data
  } catch (error) {
    console.error('Error deleting service:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to delete service.')
  }
}
