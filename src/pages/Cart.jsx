import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';

function CartPage() {
    const { cart, removeItem, incrementQuantity, decrementQuantity, clearCart, getCartTotal, loading } = useCart(); 
    const { user, isAuthenticated } = useAuth();
    const navigate = useNavigate();

    const total = getCartTotal();
    const discountPercent = user?.coupon_discount || 0;
    const discountAmount = total * (discountPercent / 100);
    const finalTotal = total - discountAmount;

    const handleCheckout = () => {
        if (!isAuthenticated) {
            alert("Для оформления заказа необходимо войти.");
            navigate('/login');
        } else if (cart.length === 0) {
            alert("Корзина пуста.");
        } else {
            navigate('/checkout');
        }
    };
    
    if (loading) {
        return <div className="container cart-page"><h2 className="page-title">Корзина</h2><p style={{ textAlign: 'center' }}>Загрузка корзины...</p></div>;
    }

    if (cart.length === 0) {
        return (
            <div className="container cart-page">
                <h2 className="page-title">Корзина</h2>
                <p style={{ textAlign: 'center' }}>Ваша корзина пуста.</p>
            </div>
        );
    }

    return (
        <div className="container cart-page">
            <h2 className="page-title">Ваша корзина</h2>
            <ul className="cart-items">
                {cart.map((item) => (
                    <li key={item.id} className="cart-item"> 
                        <div className="cart-item-details">
                            <div className="cart-item-info">
                                <span>{item.name}</span>
                                <span>{item.price.toFixed(2)} руб. x {item.quantity}</span>
                            </div>
                        </div>
                        <div className="cart-item-actions">
                            <button onClick={() => decrementQuantity(item.id)}>-</button>
                            <span>{item.quantity}</span>
                            <button onClick={() => incrementQuantity(item.id)}>+</button>
                            <span>{(item.price * item.quantity).toFixed(2)} руб.</span>
                            <button onClick={() => removeItem(item.id)} className="remove-btn">Удалить</button>
                        </div>
                    </li>
                ))}
            </ul>
            <div className="cart-summary">
                <h3>Итого к оплате: {finalTotal.toFixed(2)} руб.</h3>
                     {discountPercent > 0 && (
                        <div className="discount-info">
                    <p>Промежуточная сумма: {total.toFixed(2)} руб.</p>
                <p style={{color: 'red'}}>Скидка пользователя ({discountPercent}%): -{discountAmount.toFixed(2)} руб.</p>
            </div>
            )}
    <div className="cart-summary-buttons">
        <button className="clear-cart-btn" onClick={clearCart}>Очистить корзину</button>
        <button className="checkout-btn" onClick={handleCheckout}>
            Оформить заказ
        </button>
    </div>
</div>
        </div>
    );
}

export default CartPage;