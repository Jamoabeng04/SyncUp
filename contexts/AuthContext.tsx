import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';
import { router } from 'expo-router';


type User = {
  id: string;
  firstname: string;
  lastname: string;
  username: string;
  email: string;
  phone_number: string;
  role: string;
};

type AuthContextType = {
  user: User | null;
  login: (userData: User, token: string) => Promise<void>; // Changed signature
  logout: () => Promise<void>;
  isLoading: boolean;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load existing auth data on app start
  useEffect(() => {
    const loadAuthData = async () => {
      try {
        const [token, userData] = await Promise.all([
          SecureStore.getItemAsync('authToken'),
          AsyncStorage.getItem('userData'),
        ]);

        if (token && userData) {
          setUser(JSON.parse(userData));
        }
      } catch (error) {
        console.error('Failed to load auth data', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadAuthData();
  }, []);

  const login = async (userData: User, token: string) => {
    setIsLoading(true);
    try {
      // Store both token and full user data
      await Promise.all([
        SecureStore.setItemAsync('authToken', token),
        AsyncStorage.setItem('userData', JSON.stringify(userData)),
      ]);
      setUser(userData);
    } catch (error) {
      console.error('Login failed', error);
      Alert.alert('Error', 'Failed to save authentication data');
      throw error; // Re-throw to handle in component
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await Promise.all([
        SecureStore.deleteItemAsync('authToken'),
        AsyncStorage.removeItem('userData'),
      ]);
      setUser(null);
      router.push('/(tabs)')
    } catch (error) {
      console.error('Logout failed', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};