import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from './AuthContext'; 

const CartContext = createContext();
const API_URL = 'http://localhost:3001/api';

export function CartProvider({ children }) {
  const { userId, isAuthenticated } = useAuth(); 
  const [cart, setCart] = useState([]);


  const fetchCart = async () => {
    if (isAuthenticated && userId) {
    }
  };

  useEffect(() => {
    fetchCart();
  }, [userId, isAuthenticated]);


  const addItem = async (product) => {
    if (!isAuthenticated) return alert("Для добавления в корзину необходимо войти.");
    
    setCart((prevCart) => {
        const existingItem = prevCart.find((item) => item.id === product.id && item.selectedSize === product.selectedSize);
        if (existingItem) {
            return prevCart.map((item) =>
                item.id === product.id && item.selectedSize === product.selectedSize 
                ? { ...item, quantity: item.quantity + 1 } : item
            );
        }
        return [...prevCart, { ...product, quantity: 1 }];
    });
  };

  const removeItem = (id, selectedSize) => {
    setCart((prevCart) => prevCart.filter((item) => !(item.id === id && item.selectedSize === selectedSize)));
  };
  
  const incrementQuantity = (id, selectedSize) => {
    setCart((prevCart) =>
      prevCart.map((item) =>
        item.id === id && item.selectedSize === selectedSize ? { ...item, quantity: item.quantity + 1 } : item
      )
    );
  };

  const decrementQuantity = (id, selectedSize) => {
    setCart((prevCart) => {
      const updatedCart = prevCart.map((item) =>
        item.id === id && item.selectedSize === selectedSize ? { ...item, quantity: item.quantity - 1 } : item
      ).filter((item) => item.quantity > 0);
      return updatedCart;
    });
  };
  
  const clearCart = () => {
    setCart([]);
  };

  const getCartTotal = () => {
    return cart.reduce((total, item) => total + item.price * item.quantity, 0);
  };

  const getTotalItemsCount = () => {
    return cart.reduce((total, item) => total + item.quantity, 0);
  };

  return (
    <CartContext.Provider value={{ cart, addItem, incrementQuantity, decrementQuantity, removeItem, clearCart, getCartTotal, getTotalItemsCount, fetchCart }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}