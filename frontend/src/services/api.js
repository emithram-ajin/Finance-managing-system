import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

export function toApiError(error, fallbackMessage = 'Request failed. Please try again.') {
  const message =
    error?.response?.data?.message || error?.message || fallbackMessage
  const wrapped = new Error(message)
  wrapped.status = error?.response?.status
  wrapped.data = error?.response?.data
  return wrapped
}

export default api
