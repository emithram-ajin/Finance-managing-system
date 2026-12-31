import api, { toApiError } from './api'

export const getProducts = async () => {
  try {
    const response = await api.get('/api/products')
    return response.data?.products || []
  } catch (error) {
    console.error('Error fetching products:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to load products.')
  }
}

export const createProduct = async (payload) => {
  try {
    const response = await api.post('/api/products', payload)
    return response.data?.product || null
  } catch (error) {
    console.error('Error creating product:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to create product.')
  }
}

export const updateProduct = async (id, payload) => {
  try {
    const response = await api.put(`/api/products/${id}`, payload)
    return response.data?.product || null
  } catch (error) {
    console.error('Error updating product:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to update product.')
  }
}

export const adjustProductStock = async (id, delta) => {
  try {
    const response = await api.patch(`/api/products/${id}/stock`, { delta })
    return response.data?.product || null
  } catch (error) {
    console.error('Error adjusting product stock:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to update stock.')
  }
}

export const toggleProductStatus = async (id, status) => {
  try {
    const response = await api.patch(`/api/products/${id}/status`, { status })
    return response.data?.product || null
  } catch (error) {
    console.error('Error updating product status:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to update product status.')
  }
}

export const deleteProduct = async (id) => {
  try {
    const response = await api.delete(`/api/products/${id}`)
    return response.data
  } catch (error) {
    console.error('Error deleting product:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to delete product.')
  }
}
