import api, { toApiError } from './api'

export const getActivityLogs = async ({
  page = 1,
  limit = 20,
  search = '',
  action = 'all',
  resource = 'all',
} = {}) => {
  try {
    const response = await api.get('/api/activity-logs', {
      params: {
        page,
        limit,
        search: search || undefined,
        action: action !== 'all' ? action : undefined,
        resource: resource !== 'all' ? resource : undefined,
      },
    })
    return response.data
  } catch (error) {
    console.error('Error fetching activity logs:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to load activity log.')
  }
}

export const logClientActivity = async ({ action, resource, record, recordId, after } = {}) => {
  try {
    const response = await api.post('/api/activity-logs', {
      action,
      resource,
      record,
      recordId,
      after,
    })
    return response.data
  } catch (error) {
    console.error('Error recording client activity:', error.response?.data || error.message)
    return null
  }
}
