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

export const getNotes = async () => {
  try {
    const response = await api.get('/api/notes')
    return response.data?.notes || []
  } catch (error) {
    console.error('Error fetching notes:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to load notes.')
  }
}

export const createNote = async (noteData) => {
  try {
    const response = await api.post('/api/notes', noteData)
    return response.data?.note
  } catch (error) {
    console.error('Error creating note:', error.response?.data || error.message)
    throw toApiError(error, 'Failed to save note.')
  }
}

export const toggleNotePin = async (id) => {
  try {
    const response = await api.patch(`/api/notes/${id}/pin`)
    return response.data?.note
  } catch (error) {
    console.error('Error toggling note pin:', error.response?.data || error.message)
    throw toApiError(error, 'Failed to update note pin.')
  }
}

export const deleteNote = async (id) => {
  try {
    const response = await api.delete(`/api/notes/${id}`)
    return response.data
  } catch (error) {
    console.error('Error deleting note:', error.response?.data || error.message)
    throw toApiError(error, 'Failed to delete note.')
  }
}

export default api
