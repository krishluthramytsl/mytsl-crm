import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Change this to your API URL when testing on a device
export const API_BASE = 'http://localhost:4000/api/v1';

const client = axios.create({ baseURL: API_BASE, timeout: 15000 });

client.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('accessToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

client.interceptors.response.use(
  r => r,
  async (err) => {
    if (err.response?.status === 401) {
      await AsyncStorage.multiRemove(['accessToken', 'user']);
    }
    return Promise.reject(err);
  }
);

export default client;
