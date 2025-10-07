import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const UserContext = createContext();

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(null);       // Stores user info
  const [token, setToken] = useState(null);     // JWT token
  const [isGuest, setIsGuest] = useState(false); // Tracks guest access

  // Load user & token from AsyncStorage on app start
  useEffect(() => {
    const loadUserData = async () => {
      const storedUser = await AsyncStorage.getItem('user');
      const storedToken = await AsyncStorage.getItem('token');
      const guestFlag = await AsyncStorage.getItem('isGuest');

      if (guestFlag === 'true') {
        setIsGuest(true);
      } else if (storedUser && storedToken) {
        setUser(JSON.parse(storedUser));
        setToken(storedToken);
      }
    };
    loadUserData();
  }, []);

  // Login function (called after successful login)
  const login = async (userData, jwtToken) => {
    setUser(userData);
    setToken(jwtToken);
    setIsGuest(false);
    await AsyncStorage.setItem('user', JSON.stringify(userData));
    await AsyncStorage.setItem('token', jwtToken);
    await AsyncStorage.setItem('isGuest', 'false');
  };

  // Guest continue function
  const continueAsGuest = async () => {
    setIsGuest(true);
    await AsyncStorage.setItem('isGuest', 'true');
  };

  // Logout function
  const logout = async () => {
    setUser(null);
    setToken(null);
    setIsGuest(false);
    await AsyncStorage.removeItem('user');
    await AsyncStorage.removeItem('token');
    await AsyncStorage.removeItem('isGuest');
  };

  return (
    <UserContext.Provider
      value={{
        user,
        token,
        isGuest,
        setUser,
        setToken,
        login,
        logout,
        continueAsGuest,
      }}
    >
      {children}
    </UserContext.Provider>
  );
};

// Custom hook
export const useUser = () => useContext(UserContext);
