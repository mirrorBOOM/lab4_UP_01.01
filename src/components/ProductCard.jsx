import React, { useState, useEffect } from 'react';
import { useCart } from '../contexts/CartContext';
import axios from 'axios';

const API_URL = 'http://localhost:3001/api';

const StarRatingSimple = ({ rating }) => {
    const fullStars = Math.round(rating);
    const stars = Array(5).fill('☆').fill('★', 0, fullStars);
    return <span style={{ color: '#ffc107', fontSize: '1.0em' }}>{stars.join('')}</span>;
};

function ProductCard({ product, openReviewModal }) {
  const { cart, addItem, incrementQuantity, decrementQuantity } = useCart();
  const [avgRating, setAvgRating] = useState(0);
  const [reviewCount, setReviewCount] = useState(0);
  
  const itemInCart = cart.find((item) => item.id === product.id); 

  useEffect(() => {
    const fetchRating = async () => {
        try {
            const response = await axios.get(`${API_URL}/products/${product.id}/reviews`);
            const reviews = response.data;
            if (reviews.length > 0) {
                const totalRating = reviews.reduce((sum, r) => sum + r.rating, 0);
                setAvgRating((totalRating / reviews.length).toFixed(1));
                setReviewCount(reviews.length);
            } else {
                setAvgRating(0);
                setReviewCount(0);
            }
        } catch (error) {
            console.error('Error fetching rating:', error);
        }
    };
    fetchRating();
  }, [product.id]);

  const handleAddToCart = () => {
    addItem(product);
  };

  return (
    <div className="product-card">
      {product.image && <img src={product.image} alt={product.name} />}
      <h3>{product.name}</h3>
      <p className="description">{product.description}</p>
      
      <div className="price-info">
        <span className="price">{product.price} руб.</span>
      </div>

      {itemInCart ? (
        <div className="quantity-controls">
          <button onClick={() => decrementQuantity(product.id)}>-</button>
          <span>{itemInCart.quantity}</span>
          <button onClick={() => incrementQuantity(product.id)}>+</button>
        </div>
      ) : null}
      
      <button onClick={handleAddToCart} className="add-to-cart-button">
        {itemInCart ? 'Добавить ещё' : 'В корзину'}
      </button>

      <div style={{ marginTop: '15px', paddingTop: '10px', borderTop: '1px solid var(--border-color)', textAlign: 'center' }}>
        <p style={{margin: '0 0 5px 0', fontWeight: 'bold'}}>
            Рейтинг: {avgRating} / 5.0 
            {avgRating > 0 && <span style={{marginLeft: '5px'}}><StarRatingSimple rating={avgRating} /></span>}
        </p>
        <button 
            onClick={() => openReviewModal(product)} 
            className="button" 
            style={{ padding: '8px 15px', fontSize: '0.9em', backgroundColor: '#6c757d', width: '100%' }}
        >
            {reviewCount > 0 ? `Посмотреть отзывы (${reviewCount})` : 'Оставить первый отзыв'}
        </button>
      </div>
    </div>
  );
}

export default ProductCard;