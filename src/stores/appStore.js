/*
 * General application related logic. */

import axios from 'axios'
import { menus } from './menus'
import { jwtDecode } from 'jwt-decode'
// import { head } from 'lodash-es'

const defaultOptionPost = {
  auth: true
}

const defaultOptionGet = {
  auth: true
}

// const base_url = import.meta.env.VITE_API_URL
const base_url = (() => {
  const hostname = window.location.hostname
  const envUrl = import.meta.env.VITE_API_URL

  console.log('hostname', hostname)

  const isLocalOrIP =
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '::1' ||
    /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname) ||
    /^192\.168\.\d{1,3}\.\d{1,3}$/.test(hostname) ||
    /^172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/.test(hostname) ||
    /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)

  // Localhost atau IP lokal
  if (isLocalOrIP) {
    // Jika ENV kosong, gunakan URL halaman saat ini
    if (!envUrl || !envUrl.trim()) {
      const currentUrl = window.location.origin
      console.log('ENV VITE_API_URL kosong, menggunakan URL halaman saat ini', currentUrl)
      return currentUrl
    }
    console.log('ENV VITE_API_URL ditemukan, menggunakan ENV:', envUrl)
    return envUrl.trim()
  }

  // Domain internet
  console.log('Domain internet detected')
  return window.location.origin
})()

const fullURL = (url) => {
  if (isValidHttpUrl(url)) return url
  url = `${base_url}${url}`
  if (isValidHttpUrl(url)) return url
  return null
}

export const useAppStore = defineStore('global-application', {
  state: () => ({
    currentTheme: 'light',
    user: null,
    token: null,
    role: null,
    pageTitle: '',
    globalSnackbar: {
      model: false,
      text: '',
      color: ''
    },
    array: [1, 2, 3],
    barangSearchParam: null,
    listBarang: []
  }),

  persist: {
    //Persist currentTheme, token, user, and role
    paths: ['currentTheme', 'token', 'user', 'role']
  },

  getters: {
    isDark: (state) => state.currentTheme === 'dark',
    isLogin: (state) => state.token !== null,
    getPageTitle: (state) => {
      const temp = state.pageTitle.toString()
      console.log('getPageTitle', temp)
      return state.pageTitle !== '' && state.pageTitle != null
        ? `Apotek Pilang - ${state.pageTitle.toString()}`
        : 'Apotek Pilang'
    },
    userName: (state) => {
      if (state.user && state.user.name) return state.user.name
      return 'Guest'
    },
    menus: (state) => {
      if (state.role == null || state.token == null) return []
      return menus[state.role]
    },
    todayLocalDateString: () => {
      const today = new Date()
      const offset = today.getTimezoneOffset()
      const localDate = new Date(today.getTime() - offset * 60 * 1000)
      return localDate.toISOString().substr(0, 10)
    }
  },

  actions: {
    snackbar(text, type) {
      let color

      switch (type) {
        case 'error':
          // Vuetify error color (defined in theme)
          color = 'error'
          break

        default:
          // Vuetify primary color (defined in theme)
          color = 'primary'
          break
      }

      this.globalSnackbar = {
        model: true,
        text,
        color
      }
    },
    setPageTitle(title) {
      this.pageTitle = title
    },
    async axiosGet(url, options = defaultOptionGet) {
      url = fullURL(url)
      if (url == null) return { status: 404 }
      const headers = {
        'Content-Type': 'application/json',
        accept: '*/*'
      }
      if (options.auth && this.token != null) headers.Authorization = `Bearer ${this.token}`
      const config = { headers }
      if (options.params) config.params = options.params
      return axios.get(fullURL(url), config).catch((error) => {
        console.log(error)
        throw error
      })
    },
    async axiosPost(url, data, options = defaultOptionPost) {
      url = fullURL(url)
      if (url == null) return { status: 404 }
      var headers = {
        'Content-Type': 'application/json',
        accept: '*/*'
      }
      if (options.auth && this.token != null) headers.Authorization = `Bearer ${this.token}`
      const config = {
        headers: headers
      }
      try {
        const response = await axios.post(url, data, config)
        return response
      } catch (error) {
        return { status: 404 }
      }
    },
    async axiosPut(url, data, options = defaultOptionPost) {
      url = fullURL(url)
      if (url == null) return { status: 404 }
      var headers = {
        'Content-Type': 'application/json',
        accept: '*/*'
      }
      if (options.auth && this.token != null) headers['Authorization'] = `Bearer ${this.token}`
      const config = {
        headers: headers
      }
      try {
        const response = await axios.put(url, data, config)
        return response
      } catch (error) {
        return { status: 404 }
      }
    },
    async axiosPatch(url, data, options = defaultOptionPost) {
      url = fullURL(url)
      if (url == null) return { status: 404 }
      var headers = {
        'Content-Type': 'application/json',
        accept: '*/*'
      }
      if (options.auth && this.token != null) headers['Authorization'] = `Bearer ${this.token}`
      const config = {
        headers: headers
      }
      try {
        const response = await axios.patch(url, data, config)
        return response
      } catch (error) {
        return { status: 404 }
      }
    },
    setAuthToken(token) {
      this.token = token
    },
    axiosDelete(url, options = defaultOptionPost) {
      url = fullURL(url)
      if (url == null) return { status: 404 }
      var headers = {
        'Content-Type': 'application/json',
        accept: '*/*'
      }
      if (options.auth && this.token != null) headers['Authorization'] = `Bearer ${this.token}`
      const config = {
        headers: headers
      }
      try {
        const response = axios.delete(url, config)
        return response
      } catch (error) {
        return { status: 404 }
      }
    },
    logout() {
      this.token = null
      this.user = null
      this.role = null
    },
    checkSession() {
      if (this.token == null) {
        this.logout()
        return false
      }
      const decodedToken = jwtDecode(this.token)
      const currentTime = Math.floor(Date.now() / 1000)
      if (decodedToken.exp < currentTime) {
        this.logout()
        return false
      }
      // Optionally, you can add logic here to verify the token's validity with the server
      return true
    }
  }
})

if (import.meta.hot) import.meta.hot.accept(acceptHMRUpdate(useAppStore, import.meta.hot))
