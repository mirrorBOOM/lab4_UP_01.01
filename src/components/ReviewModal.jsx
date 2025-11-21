import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import './ReviewModal.css'; 

const API_URL = 'http://localhost:3001/api';

const StarRating = ({ rating, size = '1.2em' }) => {
    const fullStars = Math.round(rating);
    const stars = Array(5).fill('☆').fill('★', 0, fullStars);
    return <span style={{ color: '#ffc107', fontSize: size }}>{stars.join('')}</span>;
};

function ReviewModal({ productId, productName, onClose, isOpen }) {
    const { isAuthenticated, userId, user } = useAuth();
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });
    const [reviewError, setReviewError] = useState(null);
    const [reviewSuccess, setReviewSuccess] = useState(false);
    
    useEffect(() => {
        if (isOpen) {
            setReviewForm({ rating: 5, comment: '' });
            setReviewError(null);
            setReviewSuccess(false);
            fetchReviews();
        }
    }, [isOpen]);

    const fetchReviews = async () => {
        setLoading(true);
        try {
            const response = await axios.get(`${API_URL}/products/${productId}/reviews`);
            setReviews(response.data);
        } catch (error) {
            console.error('Error fetching reviews:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleFormChange = (e) => {
        setReviewForm({ ...reviewForm, [e.target.id]: e.target.value });
    };

    const handleReviewSubmit = async (e) => {
        e.preventDefault();
        setReviewError(null);
        setReviewSuccess(false);

        if (!reviewForm.comment.trim()) {
            return setReviewError('Пожалуйста, оставьте комментарий.');
        }

        try {
            const newReview = {
                userId: userId,
                productId: productId,
                rating: parseInt(reviewForm.rating),
                comment: reviewForm.comment,
            };

            const response = await axios.post(`${API_URL}/reviews`, newReview);
            
            setReviews(prev => [
                { 
                    ...response.data, 
                    user_name: user.name, 
                    review_date: new Date().toISOString()
                }, 
                ...prev
            ]);
            
            setReviewForm({ rating: 5, comment: '' });
            setReviewSuccess(true);
            
        } catch (error) {
            setReviewError(error.response?.data?.error || 'Ошибка при добавлении отзыва.');
        }
    };
    
    if (!isOpen) return null;

    const userReview = reviews.find(r => r.user_name === user?.name);
    
    const canReviewFormBeShown = isAuthenticated && !userReview;
    
    const avgRating = reviews.length > 0 ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1) : 0;
    
    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="review-modal-content" onClick={e => e.stopPropagation()}>
                <button className="close-button" onClick={onClose}>&times;</button>
                
                <h2>Отзывы о товаре: {productName}</h2>
                <h4 style={{marginTop: '10px', fontSize: '1.2em', textAlign: 'center'}}>
                    Средний рейтинг: <StarRating rating={avgRating} size="1.4em"/> ({reviews.length} отзывов)
                </h4>

                <div className="review-content-grid">
                    <div className="review-form-column">
                        {canReviewFormBeShown ? (
                            <div className="add-review-form">
                                <h3>Оставить свой отзыв</h3>
                                <form onSubmit={handleReviewSubmit}>
                                    <div className="form-group" style={{display: 'flex', alignItems: 'center', gap: '10px'}}>
                                        <label htmlFor="rating" style={{width: 'auto', marginBottom: 0}}>Оценка (1-5):</label>
                                        <select id="rating" value={reviewForm.rating} onChange={handleFormChange} required style={{width: '60px'}}>
                                            <option value="5">5</option>
                                            <option value="4">4</option>
                                            <option value="3">3</option>
                                            <option value="2">2</option>
                                            <option value="1">1</option>
                                        </select>
                                    </div>
                                    <div className="form-group">
                                        <textarea id="comment" placeholder="Комментарий" value={reviewForm.comment} onChange={handleFormChange} rows="4" required/>
                                    </div>
                                    
                                    {reviewError && <p className="error-message">{reviewError}</p>}
                                    {reviewSuccess && <p style={{color: 'green', fontWeight: 'bold'}}>Отзыв успешно добавлен!</p>}
                                    
                                    <button type="submit" className="button" style={{padding: '10px 20px', fontSize: '1em', width: '100%'}}>Отправить отзыв</button>
                                </form>
                            </div>
                        ) : (
                            <div className="add-review-form">
                                <h3>Оставить отзыв</h3>
                                {!isAuthenticated && <p>Войдите, чтобы иметь возможность оставлять отзывы.</p>}
                                {isAuthenticated && userReview && <p>Вы уже оставили отзыв на этот товар.</p>}
                            </div>
                        )}
                    </div>

                    <div className="review-list-column">
                        <h3>Отзывы пользователей ({reviews.length})</h3>
                        {loading ? (
                            <p>Загрузка отзывов...</p>
                        ) : reviews.length === 0 ? (
                            <p>Пока нет отзывов на этот товар.</p>
                        ) : (
                            <ul className="review-list" style={{listStyle: 'none', padding: 0, maxHeight: '400px', overflowY: 'auto'}}>
                                {reviews.map(review => (
                                    <li key={review.id} style={{borderBottom: '1px dotted var(--border-color)', padding: '10px 0'}}>
                                        <p style={{margin: '0 0 5px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                                            <strong style={{fontSize: '1em'}}>{review.user_name}</strong>
                                            <StarRating rating={review.rating} size="1em"/>
                                            <span style={{fontSize: '0.8em', color: '#888'}}>
                                                {new Date(review.review_date).toLocaleDateString('ru-RU')}
                                            </span>
                                        </p>
                                        <p style={{margin: 0}}>{review.comment}</p>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default ReviewModal;