import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from './AuthContext'; 

const CartContext = createContext();
const API_URL = 'http://localhost:3001/api';

export function CartProvider({ children }) {
  const { userId, isAuthenticated } = useAuth(); 
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchCart = async () => {
    if (isAuthenticated && userId) {
        setLoading(true);
        try {
            const response = await axios.get(`${API_URL}/cart/${userId}`);
            setCart(response.data);
        } catch (error) {
            console.error('Error fetching cart:', error);
            setCart([]);
        } finally {
            setLoading(false);
        }
    } else {
        setCart([]);
    }
  };

  useEffect(() => {
    fetchCart();
  }, [userId, isAuthenticated]);

  const addItem = async (product) => {
    if (!isAuthenticated) {
        alert("Для добавления в корзину необходимо войти.");
        return;
    }
    
    try {
        await axios.post(`${API_URL}/cart`, {
            userId: userId,
            productId: product.id,
            quantity: 1
        });
        
        fetchCart(); 
        
    } catch (error) {
        console.error('Error adding item to cart:', error);
        alert('Ошибка при добавлении товара в корзину.');
    }
  };

  const removeItem = async (id) => {
    if (!isAuthenticated) return;
    
    try {
        await axios.delete(`${API_URL}/cart/${userId}/${id}`);
        
        fetchCart(); 
        
    } catch (error) {
        console.error('Error removing item from cart:', error);
    }
  };
  
  const incrementQuantity = async (id) => {
    if (!isAuthenticated) return;
    
    try {
        await axios.post(`${API_URL}/cart`, {
            userId: userId,
            productId: id,
            quantity: 1
        });
        
        fetchCart(); 
    } catch (error) {
        console.error('Error incrementing quantity:', error);
    }
  };

  const decrementQuantity = async (id) => {
    if (!isAuthenticated) return;
    
    const currentItem = cart.find(item => item.id === id);
    if (currentItem && currentItem.quantity <= 1) {
        removeItem(id);
        return;
    }
    
    try {
        await axios.put(`${API_URL}/cart/decrement`, {
            userId: userId,
            productId: id
        });
        
        fetchCart(); 
    } catch (error) {
        console.error('Error decrementing quantity:', error);
    }
  };
  
  const clearCart = async () => {
    if (!isAuthenticated) return;
    
    try {
        await axios.delete(`${API_URL}/cart/${userId}`);
        
        setCart([]);
    } catch (error) {
        console.error('Error clearing cart:', error);
    }
  };

  const getCartTotal = () => {
    return cart.reduce((total, item) => total + item.price * item.quantity, 0);
  };

  const getTotalItemsCount = () => {
    return cart.reduce((total, item) => total + item.quantity, 0);
  };

  return (
    <CartContext.Provider value={{ cart, loading, addItem, incrementQuantity, decrementQuantity, removeItem, clearCart, getCartTotal, getTotalItemsCount, fetchCart }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}