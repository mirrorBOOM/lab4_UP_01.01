import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Navigate } from 'react-router-dom';
import axios from 'axios';

const API_URL = 'http://localhost:3001/api/admin';
const GENERAL_API_URL = 'http://localhost:3001/api';

const adminAxios = (userRole) => {
    const roleHeader = userRole === 'админ' ? 'admin' : ''; 
    
    return axios.create({
        baseURL: API_URL,
        headers: {
            'X-User-Role': roleHeader, 
        }
    });
};

const AdminContent = ({ userRole, categories, fetchCategories }) => {
    const [products, setProducts] = useState([]);
    const [newProduct, setNewProduct] = useState({});
    const [editingProduct, setEditingProduct] = useState(null); 
    const [loadingProducts, setLoadingProducts] = useState(false);
    
    const [newCategory, setNewCategory] = useState({ title_category: '', description: '' });
    const [editingCategory, setEditingCategory] = useState(null);
    
    const [users, setUsers] = useState([]);
    const [coupons, setCoupons] = useState([]);
    const [selectedUser, setSelectedUser] = useState('');
    const [selectedCoupon, setSelectedCoupon] = useState('');
    const [editingCoupon, setEditingCoupon] = useState(null);
    
    const [brands, setBrands] = useState([]);
    const [editingBrand, setEditingBrand] = useState(null);
    const [genders, setGenders] = useState([]); 
    
    const [orders, setOrders] = useState([]);
    const [statusOrders, setStatusOrders] = useState([]);
    
    const api = adminAxios(userRole);

    const fetchData = async () => {
        setLoadingProducts(true);
        try {
            const [productsRes, usersRes, couponsRes, brandsRes, gendersRes, ordersRes, statusRes] = await Promise.all([
                axios.get(`${GENERAL_API_URL}/products`), 
                api.get('/users'), 
                api.get('/coupons'), 
                api.get('/brands'), 
                api.get('/gender'), 
                api.get('/orders'),
                api.get('/status_orders')
            ]);
            
            setProducts(productsRes.data);
            setUsers(usersRes.data);
            setCoupons(couponsRes.data);
            setBrands(brandsRes.data); 
            setGenders(gendersRes.data); 
            setOrders(ordersRes.data);
            setStatusOrders(statusRes.data);
            
        } catch (error) {
            console.error('Error fetching data:', error);
            if (axios.isAxiosError(error) && error.response?.status === 403) {
                 console.error("403 Forbidden: Проверьте, что вы вошли как администратор (user.role === 'админ') и что заголовок 'X-User-Role' установлен правильно.");
            }
        } finally {
            setLoadingProducts(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleStatusChange = async (orderId, newStatusId) => {
        try {
            await api.put(`/orders/${orderId}/status`, { statusId: parseInt(newStatusId) });
            fetchData();
        } catch (error) {
            console.error('Error updating order status:', error);
        }
    };
    
    const handleProductChange = (e) => {
        const { name, value } = e.target;
        if (editingProduct) {
             setEditingProduct(prev => ({ ...prev, [name]: value }));
        } else {
             setNewProduct(prev => ({ ...prev, [name]: value }));
        }
    };

    const prepareProductData = (product) => ({
        title: product.title || product.name,
        description: product.description,
        price: product.price ? parseFloat(product.price) : 0, 
        quantity: product.quantity ? parseInt(product.quantity) : 0,
        image: product.image,
        brand_id: product.brand_id === 'null' || product.brand_id === '' ? null : parseInt(product.brand_id), 
        gender_id: product.gender_id === 'null' || product.gender_id === '' ? null : parseInt(product.gender_id),
        category_id: product.category_id === 'null' || product.category_id === '' ? null : parseInt(product.category_id),
    });

    const handleCreateProduct = async () => {
        try {
            const productData = prepareProductData(newProduct);
            await api.post('/products', productData);
            setNewProduct({});
            fetchData(); 
        } catch (error) {
            console.error('Error creating product:', error);
        }
    };
    
    const handleUpdateProduct = async () => {
        if (!editingProduct) return;
        try {
            const productData = prepareProductData(editingProduct);
            await api.put(`/products/${editingProduct.id}`, productData);
            
            setEditingProduct(null); 
            fetchData(); 
        } catch (error) {
            console.error('Error updating product:', error);
        }
    };

    const handleDeleteProduct = async (id) => {
        try {
            const productId = parseInt(id); 
            await api.delete(`/products/${productId}`);
            fetchData(); 
        } catch (error) {
            console.error('Error deleting product:', error);
        }
    };
    
    const startEditProduct = (product) => {
        setEditingProduct({ 
            ...product,
            title: product.name,
            category_id: product.category_id || '',
            brand_id: product.brand_id || '',
            gender_id: product.gender_id || '',
        });
        setNewProduct({}); 
    };
    
    const productForm = editingProduct || newProduct;

    const handleCategoryChange = (e) => {
        const { name, value } = e.target;
        if (editingCategory) {
            setEditingCategory(prev => ({...prev, [name]: value}));
        } else {
            setNewCategory(prev => ({...prev, [name]: value}));
        }
    };

    const handleCreateCategory = async () => {
        if (!newCategory.title_category.trim()) return;
        try {
            await api.post('/categories', { title_category: newCategory.title_category, description: newCategory.description }); 
            setNewCategory({ title_category: '', description: '' });
            fetchCategories(); 
        } catch (error) {
            console.error('Error creating category:', error);
        }
    };
    
    const handleUpdateCategory = async () => {
        if (!editingCategory) return;
        try {
            await api.put(`/categories/${editingCategory.id}`, { title_category: editingCategory.title_category, description: editingCategory.description });
            setEditingCategory(null);
            fetchCategories();
        } catch (error) {
            console.error('Error updating category:', error);
        }
    };
    
    const handleDeleteCategory = async (id) => {
        try {
            await api.delete(`/categories/${id}`);
            fetchCategories();
            setEditingCategory(null);
            fetchData(); 
        } catch (error) {
            console.error('Error deleting category:', error);
        }
    };
    
    const startEditCategory = (cat) => {
        setEditingCategory({ ...cat });
        setNewCategory({ title_category: '', description: '' }); 
    };
    
    const categoryForm = editingCategory || newCategory;

    const handleUpdateBrand = async () => {
        if (!editingBrand || !editingBrand.title.trim()) return;
        try {
            await api.put(`/brands/${editingBrand.id}`, { title: editingBrand.title });
            setEditingBrand(null);
            fetchData();
        } catch (error) {
            console.error(`Error updating brands:`, error);
        }
    };
    
    const startEditBrand = (item) => {
        setEditingBrand(item);
    };
    
    const handleUpdateCoupon = async () => {
        if (!editingCoupon || editingCoupon.percent < 1 || editingCoupon.percent > 100) return;
        try {
            await api.put(`/coupons/${editingCoupon.id}`, { percent: parseInt(editingCoupon.percent) });
            setEditingCoupon(null);
            fetchData();
        } catch (error) {
            console.error('Error updating coupon:', error);
        }
    };

    const startEditCoupon = (coupon) => {
        setEditingCoupon(coupon);
    };

    const handleAssignCoupon = async () => {
        if (!selectedUser || !selectedCoupon) return;
        try {
            await api.put('/users/assign-coupon', { userId: parseInt(selectedUser), couponId: parseInt(selectedCoupon) });
            setSelectedUser('');
            setSelectedCoupon('');
            fetchData(); 
        } catch (error) {
            console.error('Error assigning coupon:', error);
        }
    };

    const ReferenceBlock = ({ title, items, type, editingItem, setEditingItem, api, fetchData }) => {
        const [newItemState, setNewItemState] = useState(type === 'coupons' ? '' : ''); 
        
        const handleCreate = async () => {
            if (!newItemState.trim() && type !== 'coupons') return;
            if (type === 'coupons' && (!newItemState || newItemState < 1 || newItemState > 100)) return;
            
            try {
                const data = type === 'coupons' ? { percent: parseInt(newItemState) } : { title: newItemState };
                await api.post(`/${type}`, data);
                setNewItemState('');
                fetchData(); 
            } catch (error) {
                console.error(`Error creating ${type}:`, error);
            }
        };
        
        const handleDelete = async (id) => {
            try {
                await api.delete(`/${type}/${id}`);
                fetchData(); 
            } catch (error) {
                console.error(`Error deleting ${type}:`, error);
            }
        };
        
        const handleUpdate = async () => {
            const item = editingItem;
            if (!item || !item.title.trim() && type !== 'coupons') return;
            if (type === 'coupons' && (item.percent < 1 || item.percent > 100)) return;
            
            try {
                const data = type === 'coupons' ? { percent: parseInt(item.percent) } : { title: item.title };
                await api.put(`/${type}/${item.id}`, data);
                setEditingItem(null);
                fetchData();
            } catch (error) {
                console.error(`Error updating ${type}:`, error);
            }
        };
        
        const startEdit = (item) => {
            setEditingItem(item);
        };

        const isCoupon = type === 'coupons';
        const inputType = isCoupon ? 'number' : 'text';
        const valueProp = isCoupon ? editingItem?.percent : editingItem?.title;
        const updateProp = isCoupon ? 'percent' : 'title';

        const inputValue = editingItem ? valueProp : newItemState;
        const inputOnChange = (e) => {
            const newValue = e.target.value;
            if (editingItem) {
                setEditingItem({...editingItem, [updateProp]: newValue});
            } else {
                setNewItemState(newValue);
            }
        };

        return (
            <div className="admin-list-block">
                <h4 className="admin-subtitle" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '5px' }}>{title}</h4>
                <div className="form-create">
                    <input type={inputType} 
                           value={inputValue || ''} 
                           onChange={inputOnChange}
                           placeholder={isCoupon ? "Процент скидки (1-100)" : `Название ${title.toLowerCase()}`}
                           min={isCoupon ? "1" : null} max={isCoupon ? "100" : null} />
                    
                    {editingItem ? (
                        <>
                            <button onClick={handleUpdate}>Сохранить изменение</button>
                            <button onClick={() => setEditingItem(null)} className="btn-cancel">Отмена</button>
                        </>
                    ) : (
                        <button onClick={handleCreate}>Создать</button>
                    )}
                </div>

                <ul className="admin-list">
                    {items && items.map(item => (
                        <li key={item.id}>
                            <span>{isCoupon ? `${item.percent}%` : item.title}</span>
                            <div className="actions">
                                <button onClick={() => startEdit(item)} className="btn-edit">Изменить</button>
                                <button onClick={() => handleDelete(item.id)} className="btn-delete">Удалить</button>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
        );
    };

    if (loadingProducts) return <p>Загрузка данных...</p>;

    return (
        <div className="admin-content-combined">
            <div className="admin-block">
                <h3 className="admin-block-title">Управление Заказами</h3>
                <h4 className="admin-subtitle">Список заказов ({orders.length})</h4>
                <ul className="admin-table-list">
                    <li className="admin-table-header">
                        <span>Пользователь</span>
                        <span>Дата</span>
                        <span>Сумма</span>
                        <span>Статус</span>
                    </li>
                    {orders.map(order => (
                        <li key={order.orders_id}>
                            <span style={{fontWeight: 'normal'}}>
                                {order.first_name} {order.last_name} ({order.email})
                            </span>
                            <span>{new Date(order.date).toLocaleDateString('ru-RU')}</span>
                            <span>{order.total_price} руб.</span>
                            <div className="actions">
                                <select 
                                    value={order.status_orders_id}
                                    onChange={(e) => handleStatusChange(order.orders_id, e.target.value)}
                                >
                                    {statusOrders.map(status => (
                                        <option key={status.status_orders_id} value={status.status_orders_id}>
                                            {status.title}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
            
            <hr className="admin-separator"/>
            
            <div className="admin-block">
                <h3 className="admin-block-title">Управление товарами</h3>
                <h4 className="admin-subtitle">{editingProduct ? 'Редактирование товара' : 'Создание нового товара'}</h4>
                <div className="form-create">
                    <input name="title" onChange={handleProductChange} placeholder="Название" value={productForm.title || productForm.name || ''} />
                    <input name="description" onChange={handleProductChange} placeholder="Описание" value={productForm.description || ''} />
                    <input name="price" type="number" onChange={handleProductChange} placeholder="Цена" value={productForm.price || ''} />
                    <input name="image" onChange={handleProductChange} placeholder="Ссылка на изображение" value={productForm.image || ''} />
                    <input name="quantity" type="number" onChange={handleProductChange} placeholder="Количество" value={productForm.quantity || ''} />
                    
                    <select name="category_id" onChange={handleProductChange} value={productForm.category_id || ''}>
                        <option value="" disabled>Выберите категорию</option>
                        {categories && categories.map(cat => <option key={cat.id} value={cat.id}>{cat.name_category}</option>)}
                        <option value="null">Без категории</option>
                    </select>

                    <select name="brand_id" onChange={handleProductChange} value={productForm.brand_id || ''}>
                        <option value="" disabled>Выберите бренд</option>
                        {brands && brands.map(brand => <option key={brand.id} value={brand.id}>{brand.title}</option>)} 
                        <option value="null">Без бренда</option>
                    </select>
                    
                    <select name="gender_id" onChange={handleProductChange} value={productForm.gender_id || ''}>
                        <option value="" disabled>Выберите пол</option>
                        {genders && genders.map(gender => <option key={gender.id} value={gender.id}>{gender.title}</option>)}
                        <option value="null">Не указано</option> 
                    </select>
                    
                    {editingProduct ? (
                        <>
                            <button onClick={handleUpdateProduct}>Сохранить изменения</button>
                            <button onClick={() => setEditingProduct(null)} className="btn-cancel">Отмена</button>
                        </>
                    ) : (
                        <button onClick={handleCreateProduct}>Создать товар</button>
                    )}
                </div>

                <h4 className="admin-subtitle">Список и удаление товаров</h4>
                <ul className="admin-list product-list-admin">
                    {products.map(p => (
                        <li key={p.id}>
                            <span>{p.name} ({p.name_category || 'Без категории'}) - {p.price} руб.</span>
                            <div className="actions">
                                <button onClick={() => startEditProduct(p)} className="btn-edit">Изменить</button>
                                <button onClick={() => handleDeleteProduct(p.id)} className="btn-delete">Удалить</button>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>

            <hr className="admin-separator"/>

            <div className="admin-block">
                <h3 className="admin-block-title">Управление категориями</h3>
                <h4 className="admin-subtitle">{editingCategory ? 'Редактирование категории' : 'Создание новой категории'}</h4>
                <div className="form-create">
                    <input type="text" name="title_category" 
                       value={categoryForm.title_category || ''} 
                       onChange={handleCategoryChange} 
                       placeholder="Название категории" />
                    <input type="text" name="description" 
                       value={categoryForm.description || ''} 
                       onChange={handleCategoryChange} 
                       placeholder="Описание" />
                    
                    {editingCategory ? (
                        <>
                            <button onClick={handleUpdateCategory}>Сохранить изменения</button>
                            <button onClick={() => {setEditingCategory(null);}} className="btn-cancel">Отмена</button>
                            <button onClick={() => handleDeleteCategory(editingCategory.id)} className="btn-delete">Удалить категорию</button>
                        </>
                    ) : (
                        <button onClick={handleCreateCategory}>Создать</button>
                    )}
                </div>
                
                <h4 className="admin-subtitle">Список категорий</h4>
                <ul className="admin-list">
                    {categories.map((cat) => (
                        <li key={cat.id}>
                            <span>{cat.name_category}</span>
                            <div className="actions">
                                <button onClick={() => startEditCategory(cat)} className="btn-edit">Изменить</button>
                                <button onClick={() => handleDeleteCategory(cat.id)} className="btn-delete">Удалить</button>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>

            <hr className="admin-separator"/>

            <div className="admin-block">
                <h3 className="admin-block-title">Управление Брендами</h3>
                <ReferenceBlock 
                    title="Бренды" 
                    items={brands} 
                    type="brands"
                    editingItem={editingBrand}
                    setEditingItem={setEditingBrand}
                    api={api}
                    fetchData={fetchData}
                />
            </div>
            
            <hr className="admin-separator"/>

            <div className="admin-block">
                <h3 className="admin-block-title">Управление Купонами</h3>
                
                <ReferenceBlock 
                    title="Купоны" 
                    items={coupons} 
                    type="coupons"
                    editingItem={editingCoupon}
                    setEditingItem={setEditingCoupon}
                    api={api}
                    fetchData={fetchData}
                />
                
                <h3 className="admin-subtitle" style={{marginTop: '40px', borderBottom: '1px solid var(--border-color)'}}>Назначение Персональных Скидок</h3>
                <div className="form-create assign-form">
                    <select value={selectedUser} onChange={(e) => setSelectedUser(e.target.value)}>
                        <option value="" disabled>Выберите пользователя</option>
                        {users.map(u => <option key={u.id} value={u.id}>{u.name} ({u.email})</option>)}
                    </select>
                    <select value={selectedCoupon} onChange={(e) => setSelectedCoupon(e.target.value)}>
                        <option value="" disabled>Выберите купон</option>
                        {coupons.map(c => <option key={c.id} value={c.id}>{c.percent}%</option>)}
                    </select>
                    <button onClick={handleAssignCoupon}>Назначить купон</button>
                </div>

                <ul className="admin-list">
                    {users.map(u => (
                        <li key={u.id}>
                            {u.name} ({u.email}) - Скидка: 
                            <span className="discount-info">
                                {u.coupon_discount ? `${u.coupon_discount}%` : 'Нет'}
                            </span>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
};

function AdminPage() {
    const { user } = useAuth();
    const [categories, setCategories] = useState([]);

    const fetchCategories = async () => {
        try {
            const response = await axios.get(`${GENERAL_API_URL}/categories`);
            setCategories(response.data);
        } catch (err) {
            console.error('Ошибка загрузки категорий', err);
        }
    };

    useEffect(() => {
        fetchCategories();
    }, []);

    if (!user || user.role !== 'админ') {
        return <Navigate to="/dashboard" />;
    }

    return (
        <div className="container admin-page">
            <h2>Панель администратора</h2>
            <AdminContent 
                userRole={user.role} 
                categories={categories} 
                fetchCategories={fetchCategories} 
            />
        </div>
    );
}

export default AdminPage;