import React, { useContext } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { useTheme } from '../contexts/ThemeContext'; 
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';

function Header() {
  const { toggleTheme, theme } = useTheme();
  const { getTotalItemsCount } = useCart();
  const { user, logout, isAuthenticated } = useAuth(); 
  
  const isAdmin = user?.role === 'админ';

  return (
    <header className="header">
      <Link to="/dashboard" className="logo">
        Очки.ру
      </Link>
      <nav className="nav-links">
        {!isAdmin && (
          <NavLink to="/dashboard" className="nav-link">
            Главная
          </NavLink>
        )}

        <NavLink to="/catalog" className="nav-link">
          Каталог
        </NavLink>
        
        {isAdmin && (
             <NavLink to="/admin" className="nav-link">
                Админ-панель
            </NavLink>
        )}
        
        {!isAdmin && (
            <NavLink to="/cart" className="nav-link">
              Корзина ({getTotalItemsCount()})
            </NavLink>
        )}

        {!isAdmin && isAuthenticated && (
            <NavLink to="/profile" className="nav-link">
              Личный Кабинет
            </NavLink>
        )}
        
      </nav>
      <div className="header-actions">
        <div className="theme-switcher">
          <button onClick={toggleTheme}>
            <span role="img" aria-label="sun/moon">{theme === 'light' ? '🌙' : '☀️'}</span>
          </button>
        </div>
        {isAuthenticated ? (
          <>
            <span className="user-info">{user.name}</span>
            <button onClick={logout} className="logout-button">
              Выйти
            </button>
          </>
        ) : (
          <Link to="/login" className="auth-button">
            Войти
          </Link>
        )}
      </div>
    </header>
  );
}

export default Header;