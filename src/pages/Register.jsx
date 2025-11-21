import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext'; 

function RegisterPage() {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    phone: '',
    defaultAddress: '',
  });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false); 
  const navigate = useNavigate();
  const { register } = useAuth(); 

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.id]: e.target.value });
  };
  
  const isValidEmail = (email) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };
  
  const isValidPhone = (phone) => {
      const phoneDigits = phone.replace(/\D/g, '');
      return phoneDigits.length === 10;
  };

  const handleSubmit = async (e) => { 
    e.preventDefault();
    setError('');
  
    const { firstName, email, password, phone } = formData;

    if (!firstName.trim() || !email.trim() || !password.trim() || !phone.trim()) {
        return setError('Пожалуйста, заполните все обязательные поля (Имя, Email, Пароль, Телефон).');
    }
    
    if (!isValidEmail(email)) {
        return setError('Введите корректный Email.');
    }
    
    if (password.length < 3) {
        return setError('Пароль должен быть не менее 3 символов.');
    }
    
    if (!isValidPhone(phone)) {
        return setError('Номер телефона должен содержать ровно 10 цифр.');
    }

    setIsLoading(true);

    const errorMessage = await register(formData); 
    
    setIsLoading(false);

    if (errorMessage) {
      setError(errorMessage); 
    } else {
      navigate('/dashboard', { replace: true }); 
    }
  };

  return (
    <div className="login-page">
      <div className="login-form" style={{maxWidth: '500px'}}>
        <h2>Регистрация нового пользователя</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="firstName">Имя:*</label>
            <input type="text" id="firstName" value={formData.firstName} onChange={handleChange} required/>
          </div>
          <div className="form-group">
            <label htmlFor="lastName">Фамилия:</label>
            <input type="text" id="lastName" value={formData.lastName} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label htmlFor="email">Email:*</label>
            <input type="email" id="email" value={formData.email} onChange={handleChange} required/>
          </div>
          <div className="form-group">
            <label htmlFor="password">Пароль:*</label>
            <input type="password" id="password" value={formData.password} onChange={handleChange} required/>
          </div>
          <div className="form-group">
            <label htmlFor="phone">Телефон (10 цифр):*</label>
            <input type="tel" id="phone" value={formData.phone} onChange={handleChange} required pattern="\d{10}" title="Номер должен содержать 10 цифр" maxLength="10" />
          </div>
          <div className="form-group">
            <label htmlFor="defaultAddress">Адрес по умолчанию:</label>
            <textarea id="defaultAddress" value={formData.defaultAddress} onChange={handleChange} rows="2"/>
          </div>
          
          {error && <p className="error-message">{error}</p>}
          
          <button type="submit" disabled={isLoading}>
            {isLoading ? 'Регистрация...' : 'Зарегистрироваться'}
          </button>
          
          <p className="switch-auth-link">
            Уже есть аккаунт? <Link to="/login">Войти</Link>
          </p>
        </form>
      </div>
    </div>
  );
}

export default RegisterPage;