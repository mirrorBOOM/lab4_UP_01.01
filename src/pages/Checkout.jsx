import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';

const API_URL = 'http://localhost:3001/api';

const getMinDeliveryDate = () => {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
};

function CheckoutPage() {
    const { userId, isAuthenticated, user } = useAuth();
    const { cart, getCartTotal, clearCart } = useCart(); 
    const navigate = useNavigate();
    
    const [deliveryAddress, setDeliveryAddress] = useState(user?.default_address || ''); 
    const [deliveryDate, setDeliveryDate] = useState(getMinDeliveryDate());
    const minDeliveryDate = getMinDeliveryDate();
    
    const [paymentMethod, setPaymentMethod] = useState('1');
    const [isProcessing, setIsProcessing] = useState(false);
    const [error, setError] = useState(null);

    const total = getCartTotal();
    const discountPercent = user?.coupon_discount || 0;
    const discountAmount = total * (discountPercent / 100);
    const finalTotal = total - discountAmount;
    const finalTotalInteger = Math.round(finalTotal);

    if (!isAuthenticated) return <p className="container">Для оформления заказа необходимо авторизоваться.</p>;
    if (cart.length === 0) return <p className="container">Корзина пуста. <button onClick={() => navigate('/catalog')}>К каталогу</button></p>;

    const handlePlaceOrder = async () => {
        setError(null);
        
        if (!deliveryAddress.trim()) {
            return setError('Пожалуйста, введите адрес доставки.');
        }
        if (new Date(deliveryDate) < new Date(minDeliveryDate)) {
             return setError('Дата доставки не может быть раньше завтрашнего дня.');
        }
        
        setIsProcessing(true);

        try {
            const response = await axios.post(`${API_URL}/orders`, {
                userId: userId,
                total_price: finalTotalInteger,
                payment_method_id: paymentMethod,
                deliveryAddress: deliveryAddress,
                deliveryDate: deliveryDate,
            });

            clearCart(); 
            navigate(`/order-success/${response.data.order_id}`); 

        } catch (err) {
            console.error('Order placement failed:', err);
            setError(err.response?.data?.details || err.response?.data?.error || 'Ошибка оформления заказа. Проверьте консоль.');
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <div className="container checkout-page">
            <h2 className="page-title">Оформление Заказа</h2>
            
            <div className="order-details-section">
                <h3>Детали доставки</h3>
                
                <div className="form-group">
                    <label htmlFor="deliveryAddress">Адрес доставки:</label>
                    <textarea 
                        id="deliveryAddress" 
                        value={deliveryAddress} 
                        onChange={(e) => setDeliveryAddress(e.target.value)} 
                        className="form-group input"
                        rows="3"
                        required
                    />
                </div>
                
                <div className="form-group">
                    <label htmlFor="deliveryDate">Желаемая дата доставки (не ранее {minDeliveryDate}):</label>
                    <input 
                        type="date"
                        id="deliveryDate" 
                        value={deliveryDate} 
                        onChange={(e) => setDeliveryDate(e.target.value)} 
                        className="form-group input"
                        min={minDeliveryDate}
                        required
                    />
                </div>
            </div>

            <div className="payment-section">
                <h3>Способ оплаты</h3>
                <div className="form-group">
                    <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="form-group input">
                        <option value="1">Кредитная карта</option>
                        <option value="2">Наличные при доставке</option>
                    </select>
                </div>
            </div>
            
            <div className="order-summary">
                <h3>Итоговая Сумма: {finalTotal.toFixed(2)} руб.</h3>
                {discountPercent > 0 && <p className="discount-info">Скидка {discountPercent}% применена: -{discountAmount.toFixed(2)} руб.</p>}
            </div>
            
            {error && <p className="error-message">{error}</p>}
                
            <button 
                onClick={handlePlaceOrder} 
                disabled={isProcessing}
                className="button" 
                style={{backgroundColor: 'var(--button-primary-background)', marginTop: '20px', width: '100%'}}
            >
                {isProcessing ? 'Обработка...' : 'Оплатить и Оформить Заказ'}
            </button>
        </div>
    );
}

function OrderSuccessPage() {
    const { orderId } = useParams();
    const navigate = useNavigate();
    return (
        <div className="container" style={{textAlign: 'center', paddingTop: '50px'}}>
            <h2>✅ Заказ №{orderId} успешно оформлен!</h2>
            <p>Ваш заказ передан на обработку. Благодарим за покупку!</p>
            <button onClick={() => navigate('/catalog')} className="button" style={{marginTop: '20px', backgroundColor: 'var(--button-primary-background)'}}>
                Вернуться в каталог
            </button>
        </div>
    );
}

export default CheckoutPage;
export { OrderSuccessPage };