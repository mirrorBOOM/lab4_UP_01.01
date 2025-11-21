import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios'; 

const AuthContext = createContext();
const API_URL = 'http://localhost:3001/api'; 

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const storedUser = localStorage.getItem('user');
    return storedUser ? JSON.parse(storedUser) : null; 
  });
  

  useEffect(() => {
    if (user) {
      localStorage.setItem('user', JSON.stringify(user));
    } else {
      localStorage.removeItem('user');
    }
  }, [user]);

  const login = async (email, password) => {
    try {
      const response = await axios.post(`${API_URL}/login`, { email, password });
      
      setUser(response.data); 
      
      return null;
    } catch (error) {
      return error.response?.data?.error || 'Произошла неизвестная ошибка при входе.'; 
    }
  };
  
  const register = async (userData) => {
    try {
      const response = await axios.post(`${API_URL}/register`, userData);
      
      setUser(response.data); 
      
      return null;
    } catch (error) {
      return error.response?.data?.error || 'Произошла неизвестная ошибка при регистрации.'; 
    }
  };

  const logout = () => {
    setUser(null);
    window.location.replace('/login');
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, register, logout, userId: user?.id, userRole: user?.role }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  return useContext(AuthContext);
};