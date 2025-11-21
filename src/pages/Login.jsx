import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext'; 

function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false); 
  const navigate = useNavigate();
  const { login } = useAuth(); 

  const handleSubmit = async (e) => { 
    e.preventDefault();
    setError('');
  
    if (!email.trim() || !password.trim()) {
        return setError('Пожалуйста, заполните все поля.');
    }

    setIsLoading(true);

    const errorMessage = await login(email, password); 
    
    setIsLoading(false);

    if (errorMessage) {
      setError(errorMessage); 
    } else {
      navigate('/dashboard', { replace: true }); 
    }
  };

  return (
    <div className="login-page">
      <div className="login-form">
        <h2>Вход в аккаунт</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email">Email:</label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="password">Пароль:</label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          {error && <p className="error-message">{error}</p>}
          <button type="submit" disabled={isLoading}>
            {isLoading ? 'Вход...' : 'Войти'}
          </button>
          
          <p className="switch-auth-link">
            Нет аккаунта? <Link to="/register">Зарегистрироваться</Link>
          </p>
        </form>
      </div>
    </div>
  );
}

export default LoginPage;