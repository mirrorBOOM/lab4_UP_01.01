import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Navigate } from 'react-router-dom';
import axios from 'axios';

const API_URL = 'http://localhost:3001/api';

const OrderDetails = ({ order, items }) => (
    <div className="order-details-card">
        <h4>Детали заказа №{order.id}</h4>
        <p><strong>Дата заказа:</strong> {new Date(order.date).toLocaleDateString('ru-RU')}</p>
        <p><strong>Адрес доставки:</strong> {order.delivery_address}</p>
        <p><strong>Дата доставки:</strong> {order.delivery_date}</p>
        <p><strong>Статус:</strong> <span style={{color: order.status_title === 'доставлен' ? 'green' : 'orange'}}>{order.status_title}</span></p>
        <p><strong>Оплата:</strong> {order.payment_method}</p>
        <p><strong>Сумма:</strong> {order.total_price} руб.</p>
        
        <h5>Состав заказа:</h5>
        <ul>
            {items.map((item, index) => (
                <li key={index} style={{fontSize: '0.9em'}}>
                    {item.product_name} x {item.quantity} шт. ({item.price} руб./шт.)
                </li>
            ))}
        </ul>
    </div>
);

const OrdersHistory = ({ userId }) => {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [expandedOrderId, setExpandedOrderId] = useState(null);
    const [expandedOrderDetails, setExpandedOrderDetails] = useState(null);
    const [detailsLoading, setDetailsLoading] = useState(false);

    useEffect(() => {
        const fetchOrders = async () => {
            try {
                const response = await axios.get(`${API_URL}/users/${userId}/orders`);
                setOrders(response.data);
            } catch (err) {
                setError('Не удалось загрузить историю заказов.');
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchOrders();
    }, [userId]);
    
    const toggleDetails = async (orderId) => {
        if (expandedOrderId === orderId) {
            setExpandedOrderId(null);
            setExpandedOrderDetails(null);
            return;
        }
        
        setDetailsLoading(true);
        try {
            const response = await axios.get(`${API_URL}/users/${userId}/orders/${orderId}`);
            setExpandedOrderDetails(response.data);
            setExpandedOrderId(orderId);
        } catch (err) {
            setError('Не удалось загрузить детали заказа.');
            console.error(err);
        } finally {
            setDetailsLoading(false);
        }
    };

    if (loading) return <p>Загрузка истории заказов...</p>;
    if (error) return <p className="error-message">{error}</p>;

    return (
        <div className="profile-orders">
            <h3>История заказов ({orders.length})</h3>
            {orders.length === 0 ? (
                <p>У вас еще нет заказов.</p>
            ) : (
                <ul className="admin-table-list">
                    <li className="admin-table-header" style={{display: 'grid', gridTemplateColumns: '10% 20% 15% 35% 15% 5%'}}>
                        <span>ID</span>
                        <span>Дата</span>
                        <span>Сумма</span>
                        <span>Адрес доставки</span>
                        <span>Статус</span>
                        <span></span>
                    </li>
                    {orders.map(order => (
                        <React.Fragment key={order.id}>
                            <li style={{display: 'grid', gridTemplateColumns: '10% 20% 15% 35% 15% 5%'}}>
                                <span>{order.id}</span>
                                <span>{new Date(order.date).toLocaleDateString('ru-RU')}</span>
                                <span>{order.total_price} руб.</span>
                                <span>{order.delivery_address}</span>
                                <span>{order.status_title}</span>
                                <button onClick={() => toggleDetails(order.id)} style={{ padding: '5px', fontSize: '0.8em', background: 'transparent', color: 'var(--active-link-color)', border: 'none', cursor: 'pointer' }}>
                                    {expandedOrderId === order.id ? 'Скрыть' : 'Детали'}
                                </button>
                            </li>
                            {expandedOrderId === order.id && (
                                <li style={{ display: 'grid', gridTemplateColumns: '1fr', borderBottom: 'none', padding: '15px' }}>
                                    {detailsLoading ? <p>Загрузка деталей...</p> : expandedOrderDetails && <OrderDetails {...expandedOrderDetails} />}
                                </li>
                            )}
                        </React.Fragment>
                    ))}
                </ul>
            )}
        </div>
    );
};

const ProfileForm = ({ user, fetchUserData }) => {
    const [formData, setFormData] = useState({
        firstName: user.first_name,
        lastName: user.last_name || '',
        email: user.email,
        phone: user.phone_number || '',
        defaultAddress: user.default_address || '',
    });
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    
    const isValidPhone = (phone) => {
        const phoneDigits = phone.replace(/\D/g, ''); 
        return phoneDigits.length === 10;
    };

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.id]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage('');
        setError('');
        
        if (!formData.phone.trim()) {
            return setError('Поле "Телефон" не может быть пустым.');
        }
        if (!isValidPhone(formData.phone)) {
            return setError('Номер телефона должен содержать ровно 10 цифр.');
        }
        
        if (!formData.email.trim()) {
            return setError('Поле "Email" не может быть пустым.');
        }

        setIsLoading(true);
        
        try {
            await axios.put(`${API_URL}/users/${user.id}`, {
                firstName: formData.firstName,
                lastName: formData.lastName,
                email: formData.email,
                phone: formData.phone,
                defaultAddress: formData.defaultAddress,
            });
            setMessage('Данные успешно обновлены!');
            fetchUserData(); 
        } catch (err) {
            setError(err.response?.data?.error || 'Ошибка при обновлении данных.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="profile-edit-block">
            <h3>Редактирование личных данных</h3>
            <form onSubmit={handleSubmit}>
                <div className="form-group">
                    <label htmlFor="firstName">Имя:</label>
                    <input type="text" id="firstName" value={formData.firstName} onChange={handleChange} required/>
                </div>
                <div className="form-group">
                    <label htmlFor="lastName">Фамилия:</label>
                    <input type="text" id="lastName" value={formData.lastName} onChange={handleChange} />
                </div>
                <div className="form-group">
                    <label htmlFor="email">Email:</label>
                    <input type="email" id="email" value={formData.email} onChange={handleChange} required/>
                </div>
                <div className="form-group">
                    <label htmlFor="phone">Телефон (10 цифр):</label>
                    <input type="tel" id="phone" value={formData.phone} onChange={handleChange} required pattern="\d{10}" title="Номер должен содержать 10 цифр" maxLength="10"/>
                </div>
                <div className="form-group">
                    <label htmlFor="defaultAddress">Адрес по умолчанию:</label>
                    <textarea id="defaultAddress" value={formData.defaultAddress} onChange={handleChange} rows="3"/>
                </div>
                
                {message && <p style={{color: 'green', fontWeight: 'bold'}}>{message}</p>}
                {error && <p className="error-message">{error}</p>}
                
                <button type="submit" disabled={isLoading} className="button" style={{width: '100%', marginTop: '10px'}}>
                    {isLoading ? 'Сохранение...' : 'Сохранить изменения'}
                </button>
            </form>
        </div>
    );
};

const PasswordChangeForm = ({ userId }) => {
    const [oldPassword, setOldPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage('');
        setError('');
        setIsLoading(true);

        if (newPassword.length < 3) {
            setIsLoading(false);
            return setError('Новый пароль должен быть не менее 3 символов.');
        }
        
        try {
            await axios.put(`${API_URL}/users/${userId}/password`, {
                oldPassword,
                newPassword,
            });
            setMessage('Пароль успешно обновлен!');
            setOldPassword('');
            setNewPassword('');
        } catch (err) {
            setError(err.response?.data?.error || 'Ошибка при смене пароля.');
        } finally {
            setIsLoading(false);
        }
    };
    
    return (
        <div className="profile-edit-block">
            <h3>Смена пароля</h3>
            <form onSubmit={handleSubmit}>
                <div className="form-group">
                    <label htmlFor="oldPassword">Старый пароль:</label>
                    <input type="password" id="oldPassword" value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} required/>
                </div>
                <div className="form-group">
                    <label htmlFor="newPassword">Новый пароль:</label>
                    <input type="password" id="newPassword" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required/>
                </div>
                
                {message && <p style={{color: 'green', fontWeight: 'bold'}}>{message}</p>}
                {error && <p className="error-message">{error}</p>}
                
                <button type="submit" disabled={isLoading} className="button" style={{width: '100%', marginTop: '10px', backgroundColor: '#6c757d'}}>
                    {isLoading ? 'Обновление...' : 'Изменить пароль'}
                </button>
            </form>
        </div>
    );
};

function ProfilePage() {
    const { user, isAuthenticated, login } = useAuth();
    const [userData, setUserData] = useState(null);
    const [loading, setLoading] = useState(true);

    if (!isAuthenticated) {
        return <Navigate to="/login" />;
    }
    
    const fetchUserData = async () => {
        setLoading(true);
        try {
            const response = await axios.get(`${API_URL}/users/${user.id}`);
            setUserData(response.data);
        } catch (err) {
            console.error('Ошибка загрузки данных профиля:', err);
        } finally {
            setLoading(false);
        }
    };
    
    useEffect(() => {
        if (user?.id) {
            fetchUserData();
        }
    }, [user?.id]);
    
    if (loading) return <div className="container">Загрузка данных профиля...</div>;

    return (
        <div className="container profile-page">
            <h2 className="page-title">Личный Кабинет: {user.name}</h2>
            
            <div className="profile-grid">
                {userData && <ProfileForm user={userData} fetchUserData={fetchUserData} />}
                <PasswordChangeForm userId={user.id} />
            </div>

            <hr className="admin-separator" style={{margin: '50px 0'}}/>

            <OrdersHistory userId={user.id} />
        </div>
    );
}

export default ProfilePage;