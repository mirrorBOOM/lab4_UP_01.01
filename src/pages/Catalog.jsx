import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import ProductCard from '../components/ProductCard'; 
import { useAuth } from '../contexts/AuthContext'; 
import ReviewModal from '../components/ReviewModal';

const API_URL = 'http://localhost:3001/api';

const FilterBlock = ({ title, items, selected, onFilterChange, type, itemKey }) => (
    <div style={{ marginBottom: '20px' }}>
        <h4 style={{ margin: '15px 0 10px 0', fontSize: '1.1em', borderBottom: '1px solid var(--border-color)' }}>{title}</h4>
        <ul>
            {items && items.map((item) => (
                <li key={item.id} style={{ marginBottom: '5px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                        <input
                            type="checkbox"
                            checked={selected.has(item.id)}
                            onChange={() => onFilterChange(item.id, type)} 
                            style={{ accentColor: 'var(--active-link-color)' }}
                        />
                        {item[itemKey]}
                    </label>
                </li>
            ))}
        </ul>
    </div>
);

function CatalogPage() { 
    const [products, setProducts] = useState([]);
    
    const [categories, setCategories] = useState([]);
    const [brands, setBrands] = useState([]);
    const [genders, setGenders] = useState([]);
    
    const [selectedCategories, setSelectedCategories] = useState(new Set());
    const [selectedBrands, setSelectedBrands] = useState(new Set());
    const [selectedGenders, setSelectedGenders] = useState(new Set());
    
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const { user } = useAuth(); 
    
    const [modalProduct, setModalProduct] = useState(null); 

    const fetchProducts = async () => {
        setLoading(true);
        setError(null);
        try {
            const params = {};
            if (selectedCategories.size > 0) params.categoryIds = Array.from(selectedCategories).join(',');
            if (selectedBrands.size > 0) params.brandIds = Array.from(selectedBrands).join(',');
            if (selectedGenders.size > 0) params.genderIds = Array.from(selectedGenders).join(',');

            const productsResponse = await axios.get(`${API_URL}/products`, { params });
            setProducts(productsResponse.data);
            
        } catch (err) {
            setError('Ошибка загрузки товаров: ' + (err.message || 'Неизвестная ошибка'));
        } finally {
            setLoading(false);
        }
    };
    
    useEffect(() => {
        const fetchReferences = async () => {
            try {
                const [catRes, brandRes, genderRes] = await Promise.all([
                    axios.get(`${API_URL}/categories`),
                    axios.get(`${API_URL}/brands`), 
                    axios.get(`${API_URL}/gender`) 
                ]);
                setCategories(catRes.data);
                setBrands(brandRes.data);
                setGenders(genderRes.data);
            } catch (err) {
                console.error('Ошибка загрузки справочников', err);
            }
        };
        fetchReferences();
    }, []);

    useEffect(() => {
        fetchProducts();
    }, [selectedCategories, selectedBrands, selectedGenders]);

    const handleFilterChange = (id, type) => {
        const itemId = parseInt(id);
        
        const setter = type === 'category' ? setSelectedCategories : 
                       type === 'brand' ? setSelectedBrands : 
                       setSelectedGenders;

        setter(prevSet => {
            const newSet = new Set(prevSet);
            if (newSet.has(itemId)) {
                newSet.delete(itemId);
            } else {
                newSet.add(itemId);
            }
            return newSet;
        });
    };
    
    const openReviewModal = (product) => {
        setModalProduct(product);
    };

    const closeReviewModal = () => {
        setModalProduct(null);
        fetchProducts(); 
    };

    if (loading) return <div className="container">Загрузка товаров...</div>;
    if (error) return <div className="container error-message">Ошибка: {error}</div>;

    return (
        <div className="catalog-page"> 
            <aside className={`categories-filter`}>
                <h3>Фильтры товаров</h3>
                
                <FilterBlock
                    title="Категории"
                    items={categories}
                    selected={selectedCategories}
                    onFilterChange={handleFilterChange}
                    type="category"
                    itemKey="name_category"
                />
                
                <FilterBlock
                    title="Бренды"
                    items={brands}
                    selected={selectedBrands}
                    onFilterChange={handleFilterChange}
                    type="brand"
                    itemKey="title" 
                />
                
                <FilterBlock
                    title="Пол"
                    items={genders}
                    selected={selectedGenders}
                    onFilterChange={handleFilterChange}
                    type="gender"
                    itemKey="title" 
                />

            </aside>
            

            <div className="product-list">
                {products.length > 0 ? (
                    products.map((product) => (
                        <ProductCard 
                            key={product.id} 
                            product={product} 
                            openReviewModal={openReviewModal} 
                        />
                    ))
                ) : (
                    <p style={{ textAlign: 'center', width: '100%' }}>Нет товаров по выбранным фильтрам.</p>
                )}
            </div>
            
            {modalProduct && (
                <ReviewModal 
                    isOpen={!!modalProduct}
                    onClose={closeReviewModal}
                    productId={modalProduct.id}
                    productName={modalProduct.name}
                />
            )}
        </div>
    );
}

export default CatalogPage;