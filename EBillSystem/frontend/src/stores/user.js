import { defineStore } from 'pinia'
import { ref } from 'vue'
import request from '@/utils/request'

export const useUserStore = defineStore('user', () => {
  const token = ref(localStorage.getItem('token') || '')
  const user = ref(JSON.parse(localStorage.getItem('user') || 'null'))

  const setAuth = (newToken, newUser) => {
    token.value = newToken
    user.value = newUser
    localStorage.setItem('token', newToken)
    localStorage.setItem('user', JSON.stringify(newUser))
  }

  const clearAuth = () => {
    token.value = ''
    user.value = null
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  }

  const login = async (username, password) => {
    const res = await request.post('/auth/login', { username, password })
    setAuth(res.token, res.user)
    return res
  }

  const register = async (username, password, email) => {
    const res = await request.post('/auth/register', { username, password, email })
    setAuth(res.token, res.user)
    return res
  }

  const logout = () => {
    clearAuth()
  }

  return {
    token,
    user,
    login,
    register,
    logout
  }
})
