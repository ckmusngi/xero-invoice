import axios from 'axios'
import toast from 'react-hot-toast'

axios.defaults.headers.common['ngrok-skip-browser-warning'] = 'true'
const api = axios.create({
  baseURL: 'https://siesta-spray-vocally.ngrok-free.dev',
})

api.interceptors.response.use(
  (response) => {
    const method = response.config.method
    if (method === 'post' || method === 'put') {
      toast.success(response.data?.message || (method === 'post' ? 'Created successfully' : 'Updated successfully'))
    }
    return response
  },
  (error) => {
    const method = error.config?.method
    if (method === 'post' || method === 'put') {
      toast.error(error.response?.data?.message || 'Something went wrong')
    }
    return Promise.reject(error)
  }
)

export default api
