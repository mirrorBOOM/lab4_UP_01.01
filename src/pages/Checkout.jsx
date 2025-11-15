import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';

const API_URL = 'http://localhost:3001/api';

function CheckoutPage() {
    const { userId, isAuthenticated, user } = useAuth();
    const { cart, getCartTotal, clearCart } = useCart();
    const navigate = useNavigate();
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
        setIsProcessing(true);
        setError(null);

        const cartItemsData = cart.map(item => ({
            id: item.id,
            quantity: item.quantity,
            price: Math.round(item.price) 
        }));
        
        try {
            const response = await axios.post(`${API_URL}/orders`, {
                userId: userId,
                total_price: finalTotalInteger,
                payment_method_id: paymentMethod,
                cartItems: cartItemsData
            });

            clearCart(); 
            navigate(`/order-success/${response.data.order_id}`); 

        } catch (err) {
            console.error('Order placement failed:', err);
            setError(err.response?.data?.details || 'Ошибка оформления заказа. Проверьте консоль.');
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <div className="container checkout-page">
            <h2 className="page-title">Оформление Заказа</h2>
            
            <div className="order-summary">
                <h3>Итоговая Сумма: {finalTotal.toFixed(2)} руб.</h3>
                {discountPercent > 0 && <p className="discount-info">Скидка {discountPercent}% применена: -{discountAmount.toFixed(2)} руб.</p>}
            </div>

            <div className="payment-section">
                <h3>Выбор Способа Оплаты</h3>
                <div className="form-group">
                    <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="form-group input">
                        <option value="1">Кредитная карта</option>
                        <option value="2">Наличные при доставке</option>
                    </select>
                </div>
                
                {error && <p className="error-message">{error}</p>}
                
                <button 
                    onClick={handlePlaceOrder} 
                    disabled={isProcessing}
                    className="button" 
                    style={{backgroundColor: 'var(--button-primary-background)'}}
                >
                    {isProcessing ? 'Обработка...' : 'Оплатить и Оформить Заказ'}
                </button>
            </div>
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