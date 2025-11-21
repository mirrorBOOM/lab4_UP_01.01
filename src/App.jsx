import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, useTheme } from './contexts/ThemeContext'; 
import { CartProvider } from './contexts/CartContext';
import { AuthProvider } from './contexts/AuthContext';
import Header from './components/Header';
import CatalogPage from './pages/Catalog'; 
import CartPage from './pages/Cart';   
import LoginPage from './pages/Login'; 
import DashboardPage from './pages/Dashboard'; 
import AdminPage from './pages/Admin'; 
import CheckoutPage, { OrderSuccessPage } from './pages/Checkout'; 
import RegisterPage from './pages/Register';
import ProfilePage from './pages/Profile';
import './App.css';

const AppWithTheme = () => {
  const { theme } = useTheme();

  useEffect(() => {
    if (theme === 'dark') {
      document.body.classList.add('dark-theme');
    } else {
      document.body.classList.remove('dark-theme');
    }
  }, [theme]); 

  return (
    <div className="App">
      <Header />
      <main className="container">
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/catalog" element={<CatalogPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} /> 
          <Route path="/order-success/:orderId" element={<OrderSuccessPage />} /> 
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/admin" element={<AdminPage />} />
        </Routes>
      </main>
    </div>
  );
};

function App() {
  return (
    <Router> 
      <ThemeProvider>
        <AuthProvider>
          <CartProvider>
            <AppWithTheme />
          </CartProvider>
        </AuthProvider>
      </ThemeProvider>
    </Router>
  );
}

export default App;