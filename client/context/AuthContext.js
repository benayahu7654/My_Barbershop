import React, { createContext, useState, useContext, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// create context

const AuthContext = createContext();

// create provider

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadAuthDataFromStorage = async () => {
      try {
        const storedToken = await AsyncStorage.getItem('userToken');
        const storedUser = await AsyncStorage.getItem('userData');
        if (storedToken && storedUser) {
          setToken(storedToken);
          setUser(JSON.parse(storedUser));
        }
      } catch (e) {
        console.error('Failed to load auth data from storage', e);
      } finally {
        setIsLoading(false);
      }
    };
    loadAuthDataFromStorage();
  }, []);

  const login = async (userData, userToken) => {
    try {
      setUser(userData);
      setToken(userToken);
      await AsyncStorage.setItem('userData', JSON.stringify(userData));
      await AsyncStorage.setItem('userToken', userToken);
    } catch (e) {
      console.error('Failed to save auth data to storage', e);
    }
  };

  const logout = async () => {
    try {
      setUser(null);
      setToken(null);

      await AsyncStorage.removeItem('userData');
      await AsyncStorage.removeItem('userToken');
    } catch (e) {
      console.error('Failed to remove auth data from storage', e);
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  return useContext(AuthContext);
};
