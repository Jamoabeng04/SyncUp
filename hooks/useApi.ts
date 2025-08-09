// hooks/useApi.ts
import { useAuth } from '@/contexts/AuthContext';
import * as SecureStore from 'expo-secure-store';

type FetchOptions = Omit<RequestInit, 'headers'> & {
  headers?: Record<string, string>;
};

export const useApi = () => {
  const { user } = useAuth();

  const authFetch = async (url: string, options: FetchOptions = {}) => {
    const token = await SecureStore.getItemAsync('authToken');
    
    const response = await fetch(`http://192.168.0.184:8000${url}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Token ${token}`,
        ...options.headers,
      },
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Request failed');
    }

    return await response.json();
  };

  return { authFetch };




  
};