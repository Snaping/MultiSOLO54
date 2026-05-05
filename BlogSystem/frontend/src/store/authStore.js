import { create } from 'zustand'
import { authApi } from '../api'

export const useAuthStore = create((set, get) => ({
  user: null,
  token: localStorage.getItem('token'),
  isAuthenticated: !!localStorage.getItem('token'),
  isLoading: false,
  error: null,

  login: async (login, password) => {
    set({ isLoading: true, error: null })
    try {
      const response = await authApi.login({ login, password })
      localStorage.setItem('token', response.access_token)
      set({
        user: response.user,
        token: response.access_token,
        isAuthenticated: true,
        isLoading: false
      })
      return response
    } catch (error) {
      set({ error: error.message, isLoading: false })
      throw error
    }
  },

  register: async (data) => {
    set({ isLoading: true, error: null })
    try {
      const response = await authApi.register(data)
      localStorage.setItem('token', response.access_token)
      set({
        user: response.user,
        token: response.access_token,
        isAuthenticated: true,
        isLoading: false
      })
      return response
    } catch (error) {
      set({ error: error.message, isLoading: false })
      throw error
    }
  },

  logout: () => {
    localStorage.removeItem('token')
    set({
      user: null,
      token: null,
      isAuthenticated: false,
      error: null
    })
  },

  fetchCurrentUser: async () => {
    if (!get().token) return null
    set({ isLoading: true })
    try {
      const response = await authApi.getMe()
      set({ user: response.user, isLoading: false })
      return response.user
    } catch (error) {
      set({ token: null, user: null, isAuthenticated: false, isLoading: false })
      localStorage.removeItem('token')
      return null
    }
  },

  updateProfile: async (data) => {
    set({ isLoading: true, error: null })
    try {
      const response = await authApi.updateMe(data)
      set({ user: response.user, isLoading: false })
      return response
    } catch (error) {
      set({ error: error.message, isLoading: false })
      throw error
    }
  },

  isAdmin: () => get().user?.role === 'admin',
  isAuthor: () => get().user?.role === 'author'
}))
