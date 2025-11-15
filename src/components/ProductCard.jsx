import React, { useState } from 'react';
import { useCart } from '../contexts/CartContext';

function ProductCard({ product }) {
  const { cart, addItem, incrementQuantity, decrementQuantity } = useCart();
  const [selectedSize, setSelectedSize] = useState('');

  const originalPrice = product.price;

  const itemInCart = cart.find((item) => item.id === product.id && item.selectedSize === selectedSize);

  const handleAddToCart = () => {
    if (!selectedSize) {
      alert('Пожалуйста, выберите размер!');
      return;
    }
    addItem({ 
        ...product, 
        price: originalPrice,
        selectedSize 
    });
  };

  const availableSizes = product.size ? product.size.split(',').map(size => size.trim()) : [];

  return (
    <div className="product-card">
      {product.image && <img src={product.image} alt={product.name} />}
      <h3>{product.name}</h3>
      <p className="description">{product.description}</p>
      
      <div className="price-info">
        <span className="price">{originalPrice} руб.</span>
      </div>

      {availableSizes.length > 0 && (
        <div className="size-select">
          <label htmlFor={`size-${product.id}`}>Размер: </label>
          <select
            id={`size-${product.id}`}
            value={selectedSize}
            onChange={(e) => setSelectedSize(e.target.value)}
            required
          >
            <option value="" disabled>Выберите размер</option>
            {availableSizes.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </div>
      )}
      {itemInCart ? (
        <div className="quantity-controls">
          <button onClick={() => decrementQuantity(product.id, itemInCart.selectedSize)}>-</button>
          <span>{itemInCart.quantity}</span>
          <button onClick={() => incrementQuantity(product.id, itemInCart.selectedSize)}>+</button>
        </div>
      ) : null}
      <button onClick={handleAddToCart} className="add-to-cart-button" disabled={!selectedSize}>
        {itemInCart ? 'Добавить ещё' : 'В корзину'}
      </button>
    </div>
  );
}

export default ProductCard;