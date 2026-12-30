import api, { toApiError } from './api'

export const getCategories = async () => {
  try {
    const response = await api.get('/api/categories')
    return {
      income: response.data?.income || [],
      expenses: response.data?.expenses || [],
    }
  } catch (error) {
    console.error('Error fetching categories:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to load categories.')
  }
}

export const createCategoryGroup = async ({ kind, name }) => {
  try {
    const response = await api.post('/api/categories/groups', { kind, name })
    return response.data?.group || null
  } catch (error) {
    console.error('Error creating category group:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to create category group.')
  }
}

export const updateCategoryGroup = async (groupId, { name }) => {
  try {
    const response = await api.put(`/api/categories/groups/${groupId}`, { name })
    return response.data?.group || null
  } catch (error) {
    console.error('Error updating category group:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to update category group.')
  }
}

export const deleteCategoryGroup = async (groupId) => {
  try {
    const response = await api.delete(`/api/categories/groups/${groupId}`)
    return response.data
  } catch (error) {
    console.error('Error deleting category group:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to delete category group.')
  }
}

export const createCategory = async (groupId, { name, subcategories }) => {
  try {
    const response = await api.post(`/api/categories/groups/${groupId}/categories`, {
      name,
      subcategories,
    })
    return response.data?.group || null
  } catch (error) {
    console.error('Error creating category:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to create category.')
  }
}

export const updateCategory = async (
  groupId,
  categoryId,
  { name, subcategories, targetGroupId }
) => {
  try {
    const response = await api.put(
      `/api/categories/groups/${groupId}/categories/${categoryId}`,
      { name, subcategories, targetGroupId }
    )
    return response.data?.updatedGroups || []
  } catch (error) {
    console.error('Error updating category:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to update category.')
  }
}

export const deleteCategory = async (groupId, categoryId) => {
  try {
    const response = await api.delete(
      `/api/categories/groups/${groupId}/categories/${categoryId}`
    )
    return response.data?.group || null
  } catch (error) {
    console.error('Error deleting category:', error.response?.data || error.message)
    throw toApiError(error, 'Unable to delete category.')
  }
}
