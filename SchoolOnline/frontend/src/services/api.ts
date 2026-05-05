import axios from 'axios';
import type {
  Course,
  Video,
  Question,
  LearningProgress,
  QuizAttempt,
  VideoStream,
  User
} from '@/types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

export const courseApi = {
  getCourses: async (): Promise<Course[]> => {
    const response = await api.get('/courses/');
    return response.data;
  },

  getCourse: async (id: number): Promise<Course> => {
    const response = await api.get(`/courses/${id}/`);
    return response.data;
  },

  getCourseChapters: async (id: number) => {
    const response = await api.get(`/courses/${id}/chapters/`);
    return response.data;
  },
};

export const videoApi = {
  getVideo: async (id: number): Promise<Video> => {
    const response = await api.get(`/videos/${id}/`);
    return response.data;
  },

  getVideoStream: async (id: number): Promise<VideoStream> => {
    const response = await api.get(`/videos/${id}/stream/`);
    return response.data;
  },

  getVideoProgress: async (id: number): Promise<LearningProgress> => {
    try {
      const response = await api.get(`/videos/${id}/progress/`);
      return response.data;
    } catch (error) {
      return {
        id: 0,
        video: id,
        video_title: '',
        progress: 0,
        last_position: 0,
        is_completed: false,
        updated_at: new Date().toISOString()
      } as LearningProgress;
    }
  },

  updateVideoProgress: async (id: number, data: {
    progress: number;
    last_position: number;
    is_completed: boolean;
  }): Promise<LearningProgress> => {
    const response = await api.post(`/videos/${id}/progress/`, data);
    return response.data;
  },

  getVideoQuestions: async (id: number): Promise<Question[]> => {
    try {
      const response = await api.get(`/videos/${id}/questions/`);
      return response.data;
    } catch (error) {
      return [];
    }
  },

  submitQuiz: async (id: number, answers: Record<string, string>): Promise<QuizAttempt> => {
    const response = await api.post(`/videos/${id}/submit/`, { answers });
    return response.data;
  },

  getVideoAttempts: async (id: number): Promise<QuizAttempt[]> => {
    try {
      const response = await api.get(`/videos/${id}/attempts/`);
      return response.data;
    } catch (error) {
      return [];
    }
  },
};

export const authApi = {
  register: async (data: {
    username: string;
    email: string;
    password: string;
    password_confirm: string;
    first_name?: string;
    last_name?: string;
  }) => {
    const response = await api.post('/auth/register/', data);
    return response.data;
  },

  login: async (username: string, password: string) => {
    const response = await api.post('/auth/login/', { username, password });
    if (response.data.access) {
      localStorage.setItem('access_token', response.data.access);
      localStorage.setItem('refresh_token', response.data.refresh);
    }
    return response.data;
  },

  logout: () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
  },

  getCurrentUser: async (): Promise<User> => {
    const response = await api.get('/auth/user/');
    return response.data;
  },
};

export default api;
