const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001; 

app.use(cors({ origin: 'http://localhost:5173' })); 
app.use(express.json());

const pool = new Pool({
  host: process.env.PG_HOST,
  user: process.env.PG_USER,
  password: process.env.PG_PASSWORD,
  database: process.env.PG_DATABASE,
  port: process.env.PG_PORT,
});

pool.connect((err, client, release) => {
  if (err) {
    console.error('Error connecting to database:', err.message, err.stack);
    return;
  }
  console.log('Successfully connected to PostgreSQL');
  release();
});

const checkAdmin = (req, res, next) => {
    const userRole = req.headers['x-user-role']; 
    if (userRole === 'admin') { 
        next();
    } else {
        res.status(403).json({ error: 'Доступ запрещен. Требуется роль администратора.' });
    }
};

const adminRouter = express.Router();


adminRouter.post('/products', checkAdmin, async (req, res) => {
  const { title, description, price, image, brand_id, category_id, gender_id, quantity } = req.body; 
  try {
    const { rows } = await pool.query(`
      INSERT INTO products (title, description, price, image, brand_id, category_id, gender_id, quantity) 
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8) 
      RETURNING products_id AS id, title AS name, price, image, description, quantity, category_id, brand_id, gender_id
    `, [title, description, price, image, brand_id, category_id, gender_id, quantity]);
    res.status(201).json(rows[0]);
  } catch (error) {
    console.error('Error adding product:', error);
    res.status(500).json({ error: 'Server error', details: error.message });
  }
});

adminRouter.put('/products/:id', checkAdmin, async (req, res) => {
  const { id } = req.params;
  const { title, description, price, image, brand_id, category_id, gender_id, quantity } = req.body;
  try {
    const { rowCount } = await pool.query(`
      UPDATE products 
      SET title=$1, description=$2, price=$3, image=$4, brand_id=$5, category_id=$6, gender_id=$7, quantity=$8
      WHERE products_id = $9
    `, [title, description, price, image, brand_id, category_id, gender_id, quantity, id]);
    
    if (rowCount === 0) return res.status(404).json({ message: 'Товар не найден' });
    res.json({ message: 'Товар успешно обновлен' });
  } catch (error) {
    console.error('Error updating product:', error);
    res.status(500).json({ error: 'Server error', details: error.message });
  }
});

adminRouter.delete('/products/:id', checkAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    const { rowCount } = await pool.query('DELETE FROM products WHERE products_id = $1', [id]);
    
    if (rowCount === 0) return res.status(404).json({ message: 'Товар не найден' });
    res.json({ message: 'Товар успешно удален' });
  } catch (error) {
    res.status(500).json({ error: 'Server error', details: error.message });
  }
});

adminRouter.post('/categories', checkAdmin, async (req, res) => {
  const { title_category, description } = req.body;
  try {
    const { rows } = await pool.query(`
      INSERT INTO category (title_category, description) VALUES ($1, $2) 
      RETURNING category_id AS id, title_category AS name_category, description
    `, [title_category, description]);
    res.status(201).json(rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Server error', details: error.message });
  }
});

adminRouter.put('/categories/:id', checkAdmin, async (req, res) => {
    const { id } = req.params;
    const { title_category, description } = req.body;
    try {
        const { rowCount } = await pool.query(`
            UPDATE category 
            SET title_category=$1, description=$2
            WHERE category_id = $3
        `, [title_category, description, id]);
        
        if (rowCount === 0) return res.status(404).json({ message: 'Категория не найдена' });
        res.json({ message: 'Категория успешно обновлена' });
    } catch (error) {
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});

adminRouter.delete('/categories/:id', checkAdmin, async (req, res) => {
    const { id } = req.params;
    try {
        await pool.query('UPDATE products SET category_id = NULL WHERE category_id = $1', [id]);
        
        const { rowCount } = await pool.query('DELETE FROM category WHERE category_id = $1', [id]);
        
        if (rowCount === 0) return res.status(404).json({ message: 'Категория не найдена' });
        res.json({ message: 'Категория успешно удалена' });
    } catch (error) {
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});

adminRouter.get('/categories/:id/products', checkAdmin, async (req, res) => {
    const { id } = req.params;
    try {
        const { rows } = await pool.query(`
            SELECT p.products_id AS id, p.title AS name, p.price, p.image
            FROM products p
            WHERE p.category_id = $1
            ORDER BY p.products_id
        `, [id]);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});

adminRouter.put('/products/:productId/category', checkAdmin, async (req, res) => {
    const { productId } = req.params;
    const { categoryId } = req.body; 
    
    const newCategoryId = categoryId === null ? null : parseInt(categoryId);

    try {
        const { rowCount } = await pool.query(
            'UPDATE products SET category_id = $1 WHERE products_id = $2', 
            [newCategoryId, productId]
        );
        
        if (rowCount === 0) return res.status(404).json({ message: 'Товар не найден' });
        res.json({ message: 'Категория товара успешно изменена.' });

    } catch (error) {
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});

adminRouter.get('/products/uncategorized', checkAdmin, async (req, res) => {
    try {
        const { rows } = await pool.query(`
            SELECT products_id AS id, title AS name, price
            FROM products
            WHERE category_id IS NULL OR category_id = 0
            ORDER BY products_id
        `);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});

adminRouter.get('/users', checkAdmin, async (req, res) => {
    try {
        const { rows } = await pool.query(`
            SELECT u.users_id AS id, u.email, u.first_name AS name, u.discount_coupon_id AS coupon_id, dc.percent_discount AS coupon_discount
            FROM users u
            LEFT JOIN roles r ON u.roles_id = r.roles_id
            LEFT JOIN discount_coupon dc ON u.discount_coupon_id = dc.discount_coupon_id
            WHERE u.roles_id = 2 
            ORDER BY u.users_id
        `);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});

adminRouter.get('/coupons', checkAdmin, async (req, res) => {
    try {
        const { rows } = await pool.query(`
            SELECT discount_coupon_id AS id, percent_discount AS percent FROM discount_coupon ORDER BY percent
        `);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});

adminRouter.put('/users/assign-coupon', checkAdmin, async (req, res) => {
    const { userId, couponId } = req.body;
    try {
        await pool.query('UPDATE users SET discount_coupon_id = $1 WHERE users_id = $2', [couponId, userId]);
        res.json({ message: 'Купон успешно назначен пользователю' });
    } catch (error) {
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});

adminRouter.post('/coupons', checkAdmin, async (req, res) => {
    const { percent } = req.body;
    try {
        const { rows } = await pool.query(
            'INSERT INTO discount_coupon (percent_discount) VALUES ($1) RETURNING discount_coupon_id AS id, percent_discount AS percent', 
            [percent]
        );
        res.status(201).json(rows[0]);
    } catch (error) {
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});

adminRouter.put('/coupons/:id', checkAdmin, async (req, res) => {
    const { id } = req.params;
    const { percent } = req.body;
    try {
        const { rowCount } = await pool.query(
            'UPDATE discount_coupon SET percent_discount = $1 WHERE discount_coupon_id = $2', 
            [percent, id]
        );
        if (rowCount === 0) return res.status(404).json({ message: 'Купон не найден' });
        res.json({ message: 'Купон успешно обновлен' });
    } catch (error) {
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});

adminRouter.delete('/coupons/:id', checkAdmin, async (req, res) => {
    const { id } = req.params;
    try {
        await pool.query('UPDATE users SET discount_coupon_id = NULL WHERE discount_coupon_id = $1', [id]);
        
        const { rowCount } = await pool.query('DELETE FROM discount_coupon WHERE discount_coupon_id = $1', [id]);
        
        if (rowCount === 0) return res.status(404).json({ message: 'Купон не найден' });
        res.json({ message: 'Купон успешно удален' });
    } catch (error) {
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});

adminRouter.get('/brands', checkAdmin, async (req, res) => {
    try {
        const { rows } = await pool.query('SELECT brand_id AS id, title_brand AS title FROM brand ORDER BY title');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});

adminRouter.post('/brands', checkAdmin, async (req, res) => {
    const { title } = req.body;
    try {
        const { rows } = await pool.query('INSERT INTO brand (title_brand) VALUES ($1) RETURNING brand_id AS id, title_brand AS title', [title]);
        res.status(201).json(rows[0]);
    } catch (error) {
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});

adminRouter.put('/brands/:id', checkAdmin, async (req, res) => {
    const { id } = req.params;
    const { title } = req.body;
    try {
        const { rowCount } = await pool.query('UPDATE brand SET title_brand = $1 WHERE brand_id = $2', [title, id]);
        if (rowCount === 0) return res.status(404).json({ message: 'Бренд не найден' });
        res.json({ message: 'Бренд успешно обновлен' });
    } catch (error) {
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});

adminRouter.delete('/brands/:id', checkAdmin, async (req, res) => {
    const { id } = req.params;
    try {
        await pool.query('UPDATE products SET brand_id = NULL WHERE brand_id = $1', [id]);
        
        const { rowCount } = await pool.query('DELETE FROM brand WHERE brand_id = $1', [id]);
        if (rowCount === 0) return res.status(404).json({ message: 'Бренд не найден' });
        res.json({ message: 'Бренд успешно удален' });
    } catch (error) {
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});

adminRouter.get('/gender', checkAdmin, async (req, res) => {
    try {
        const { rows } = await pool.query('SELECT gender_id AS id, name AS title FROM gender ORDER BY title');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});

adminRouter.post('/gender', checkAdmin, async (req, res) => {
    const { title } = req.body;
    try {
        const { rows } = await pool.query('INSERT INTO gender (name) VALUES ($1) RETURNING gender_id AS id, name AS title', [title]);
        res.status(201).json(rows[0]);
    } catch (error) {
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});

adminRouter.put('/gender/:id', checkAdmin, async (req, res) => {
    const { id } = req.params;
    const { title } = req.body;
    try {
        const { rowCount } = await pool.query('UPDATE gender SET name = $1 WHERE gender_id = $2', [title, id]);
        if (rowCount === 0) return res.status(404).json({ message: 'Пол не найден' });
        res.json({ message: 'Пол успешно обновлен' });
    } catch (error) {
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});

adminRouter.delete('/gender/:id', checkAdmin, async (req, res) => {
    const { id } = req.params;
    try {
        await pool.query('UPDATE products SET gender_id = NULL WHERE gender_id = $1', [id]);
        
        const { rowCount } = await pool.query('DELETE FROM gender WHERE gender_id = $1', [id]);
        if (rowCount === 0) return res.status(404).json({ message: 'Пол не найден' });
        res.json({ message: 'Пол успешно удален' });
    } catch (error) {
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});

adminRouter.get('/orders', checkAdmin, async (req, res) => {
    try {
        const { rows } = await pool.query(`
            SELECT 
                o.orders_id, o.date, o.total_price, o.status_orders_id,
                o.delivery_address, o.delivery_date,
                u.first_name, u.last_name, u.email,
                so.title AS status_title
            FROM orders o
            JOIN users u ON o.users_id = u.users_id
            JOIN status_orders so ON o.status_orders_id = so.status_orders_id
            ORDER BY o.orders_id DESC
        `);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});

adminRouter.get('/status_orders', checkAdmin, async (req, res) => {
    try {
        const { rows } = await pool.query('SELECT status_orders_id, title FROM status_orders ORDER BY status_orders_id');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});

adminRouter.put('/orders/:id/status', checkAdmin, async (req, res) => {
    const { id } = req.params;
    const { statusId } = req.body;
    try {
        const { rowCount } = await pool.query(
            'UPDATE orders SET status_orders_id = $1 WHERE orders_id = $2', 
            [statusId, id]
        );
        if (rowCount === 0) return res.status(404).json({ message: 'Заказ не найден' });
        res.json({ message: 'Статус заказа обновлен' });
    } catch (error) {
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});

app.use('/api/admin', adminRouter);



app.get('/api/products', async (req, res) => {
  try {
    const { categoryIds, brandIds, genderIds } = req.query; 
    
    let query = `
      SELECT p.products_id AS id, p.title AS name, p.description, p.price, p.image, p.quantity,
             p.category_id AS category_id, c.title_category AS name_category, 
             p.brand_id AS brand_id, b.title_brand AS name_brand,
             p.gender_id AS gender_id, g.name AS gender_name
      FROM products p
      LEFT JOIN category c ON p.category_id = c.category_id
      LEFT JOIN brand b ON p.brand_id = b.brand_id
      LEFT JOIN gender g ON p.gender_id = g.gender_id
    `;
    
    const values = [];
    const conditions = [];
    let paramIndex = 1;

    const buildInClause = (ids, fieldName) => {
        if (!ids) return null;
        const idsArray = ids.split(',').map(id => parseInt(id.trim())).filter(id => !isNaN(id));
        if (idsArray.length === 0) return null;
        
        const placeholders = idsArray.map(() => `$${paramIndex++}`).join(', ');
        values.push(...idsArray);
        return `${fieldName} IN (${placeholders})`;
    };
    
    const categoryCondition = buildInClause(categoryIds, 'p.category_id');
    const brandCondition = buildInClause(brandIds, 'p.brand_id');
    const genderCondition = buildInClause(genderIds, 'p.gender_id');
    
    if (categoryCondition) conditions.push(categoryCondition);
    if (brandCondition) conditions.push(brandCondition);
    if (genderCondition) conditions.push(genderCondition);

    if (conditions.length > 0) {
        query += ` WHERE ` + conditions.join(' AND ');
    }
    
    query += ` ORDER BY p.products_id`;

    const { rows } = await pool.query(query, values);
    res.json(rows);
    
  } catch (error) {
    res.status(500).json({ error: 'Server error', details: error.message || 'No details available' });
  }
});

app.post('/api/register', async (req, res) => {
    const { firstName, lastName, email, password, phone, defaultAddress } = req.body;

    if (!firstName || !email || !password || !phone) {
        return res.status(400).json({ error: 'Необходимо заполнить имя, Email, пароль и телефон.' });
    }

    try {
        const { rowCount: existingUserCount } = await pool.query('SELECT 1 FROM users WHERE email = $1', [email]);
        if (existingUserCount > 0) {
            return res.status(409).json({ error: 'Пользователь с таким Email уже зарегистрирован.' });
        }

        const { rows } = await pool.query(`
            INSERT INTO users (first_name, last_name, email, password, phone_number, default_address, roles_id) 
            VALUES ($1, $2, $3, $4, $5, $6, 2) 
            RETURNING users_id AS id, email, first_name AS name, roles_id
        `, [firstName, lastName, email, password, phone, defaultAddress]);
        
        const newUser = rows[0];
        res.status(201).json({
            id: newUser.id,
            email: newUser.email,
            name: newUser.name,
            role: 'пользователь',
            coupon_discount: 0 
        });

    } catch (error) {
        console.error('Error during registration:', error);
        res.status(500).json({ error: 'Ошибка сервера при регистрации', details: error.message });
    }
});

app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const { rows } = await pool.query(`
      SELECT u.users_id AS id, u.email, u.password, u.first_name AS name, u.roles_id, r.title AS role, 
             dc.percent_discount AS coupon_discount
      FROM users u
      LEFT JOIN roles r ON u.roles_id = r.roles_id
      LEFT JOIN discount_coupon dc ON u.discount_coupon_id = dc.discount_coupon_id
      WHERE u.email = $1
    `, [email]);
    
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Неверный Email или пароль' });
    }
    
    const user = rows[0];
    const isMatch = (password === user.password); 
    
    if (!isMatch) {
      return res.status(401).json({ error: 'Неверный Email или пароль' });
    }
    
    res.json({
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        coupon_discount: user.coupon_discount || 0 
    });
    
  } catch (error) {
    res.status(500).json({ error: 'Ошибка сервера при авторизации' });
  }
});

app.post('/api/orders', async (req, res) => {
    const { userId, total_price, payment_method_id, deliveryAddress, deliveryDate } = req.body; 
    const client = await pool.connect();
    
    try {
        await client.query('BEGIN');
        
        const date = new Date();
        
        const orderResult = await client.query(`
            INSERT INTO orders (users_id, date, total_price, delivery_address, delivery_date, status_orders_id) 
            VALUES ($1, $2, $3, $4, $5, 1) RETURNING orders_id
        `, [userId, date, total_price, deliveryAddress, deliveryDate]); 
        const order_id = orderResult.rows[0].orders_id;

        const cartItemsResult = await client.query(`
            SELECT c.products_id, c.quantity, p.price 
            FROM cart c
            JOIN products p ON c.products_id = p.products_id
            WHERE c.user_id = $1
        `, [userId]);
        
        const cartItems = cartItemsResult.rows;

        if (cartItems.length === 0) {
            await client.query('ROLLBACK');
            return res.status(400).json({ error: 'Корзина пользователя пуста.' });
        }

        for (const item of cartItems) {
            await client.query(`
                INSERT INTO order_items (orders_id, products_id, quantity, price) 
                VALUES ($1, $2, $3, $4)
            `, [order_id, item.products_id, item.quantity, item.price]);
            
            await client.query('UPDATE products SET quantity = quantity - $1 WHERE products_id = $2', [item.quantity, item.products_id]);
        }

        await client.query(`
            INSERT INTO payment (orders_id, date, methods_id, status_payment_id) 
            VALUES ($1, $2, $3, 1) 
        `, [order_id, date, payment_method_id]);

        await client.query('DELETE FROM cart WHERE user_id = $1', [userId]);
        
        await client.query('COMMIT');
        res.json({ order_id, message: 'Заказ успешно оформлен' });
        
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Transaction Error:', error);
        res.status(500).json({ error: 'Server error', details: error.message });
    } finally {
        client.release();
    }
});

app.get('/api/cart/:userId', async (req, res) => {
    const { userId } = req.params;
    try {
        const { rows } = await pool.query(`
            SELECT 
                c.cart_id, c.quantity, c.products_id AS id,
                p.title AS name, p.price, p.image
            FROM cart c
            JOIN products p ON c.products_id = p.products_id
            WHERE c.user_id = $1
            ORDER BY c.added_at
        `, [userId]);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});

app.post('/api/cart', async (req, res) => {
    const { userId, productId, quantity = 1 } = req.body;
    try {
        const { rows } = await pool.query(`
            INSERT INTO cart (user_id, products_id, quantity)
            VALUES ($1, $2, $3)
            ON CONFLICT (user_id, products_id) 
            DO UPDATE SET quantity = cart.quantity + $3, added_at = NOW() 
            RETURNING cart_id, quantity
        `, [userId, productId, quantity]);
        
        res.status(201).json(rows[0]); 
    } catch (error) {
        console.error('Error adding/updating cart item:', error);
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});

app.put('/api/cart/decrement', async (req, res) => {
    const { userId, productId } = req.body;
    const client = await pool.connect();

    try {
        await client.query('BEGIN');
        
        const { rowCount } = await client.query(`
            UPDATE cart 
            SET quantity = quantity - 1
            WHERE user_id = $1 AND products_id = $2 AND quantity > 0
        `, [userId, productId]);

        if (rowCount === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ error: 'Товар в корзине не найден или количество уже 0.' });
        }
        
        await client.query(`
            DELETE FROM cart 
            WHERE user_id = $1 AND products_id = $2 AND quantity = 0
        `, [userId, productId]);

        await client.query('COMMIT');
        res.json({ message: 'Количество товара уменьшено.' });

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Error decrementing cart item:', error);
        res.status(500).json({ error: 'Server error', details: error.message });
    } finally {
        client.release();
    }
});

app.delete('/api/cart/:userId/:productId', async (req, res) => {
    const { userId, productId } = req.params;
    try {
        await pool.query('DELETE FROM cart WHERE user_id = $1 AND products_id = $2', [userId, productId]);
        res.json({ message: 'Товар удален из корзины.' });
    } catch (error) {
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});

app.delete('/api/cart/:userId', async (req, res) => {
    const { userId } = req.params;
    try {
        await pool.query('DELETE FROM cart WHERE user_id = $1', [userId]);
        res.json({ message: 'Корзина очищена.' });
    } catch (error) {
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});

app.get('/api/products/:productId/reviews', async (req, res) => {
    const { productId } = req.params;
    try {
        const { rows } = await pool.query(`
            SELECT 
                r.review_id AS id, r.rating, r.comment, r.review_date,
                u.first_name AS user_name
            FROM reviews r
            JOIN users u ON r.users_id = u.users_id
            WHERE r.products_id = $1
            ORDER BY r.review_date DESC
        `, [productId]);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});

app.post('/api/reviews', async (req, res) => {
    const { userId, productId, rating, comment } = req.body;
    
    if (rating < 1 || rating > 5) {
        return res.status(400).json({ error: 'Рейтинг должен быть от 1 до 5.' });
    }
    
    try {
        const { rowCount: purchaseCount } = await pool.query(`
            SELECT 1 
            FROM order_items oi
            JOIN orders o ON oi.orders_id = o.orders_id
            WHERE o.users_id = $1 
              AND oi.products_id = $2
              AND o.status_orders_id = 4  
            LIMIT 1
        `, [userId, productId]);
        
        if (purchaseCount === 0) {
            return res.status(403).json({ error: 'Вы можете оставить отзыв только на доставленный товар, который вы купили.' });
        }
        
        const { rows } = await pool.query(`
            INSERT INTO reviews (products_id, users_id, rating, comment)
            VALUES ($1, $2, $3, $4)
            RETURNING review_id AS id, rating, comment, review_date
        `, [productId, userId, rating, comment]);
        
        const userRes = await pool.query('SELECT first_name FROM users WHERE users_id = $1', [userId]);

        res.status(201).json({ 
            ...rows[0],
            user_name: userRes.rows[0].first_name
        });
        
    } catch (error) {
        if (error.code === '23505') { 
            return res.status(409).json({ error: 'Вы уже оставляли отзыв на этот товар.' });
        }
        console.error('Error submitting review:', error);
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});

app.get('/api/users/:userId', async (req, res) => {
    const { userId } = req.params;
    try {
        const { rows } = await pool.query(`
            SELECT users_id AS id, email, first_name, last_name, phone_number, default_address 
            FROM users 
            WHERE users_id = $1
        `, [userId]);
        
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Пользователь не найден' });
        }
        res.json(rows[0]);
    } catch (error) {
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});

app.put('/api/users/:userId', async (req, res) => {
    const { userId } = req.params;
    const { firstName, lastName, email, phone, defaultAddress } = req.body;
    
    try {
        const { rowCount } = await pool.query(`
            UPDATE users 
            SET first_name = $1, last_name = $2, email = $3, phone_number = $4, default_address = $5
            WHERE users_id = $6
        `, [firstName, lastName, email, phone, defaultAddress, userId]);
        
        if (rowCount === 0) return res.status(404).json({ message: 'Пользователь не найден' });
        res.json({ message: 'Данные успешно обновлены.' });
    } catch (error) {
        if (error.code === '23505') { 
             return res.status(409).json({ error: 'Email уже используется другим пользователем.' });
        }
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});

app.put('/api/users/:userId/password', async (req, res) => {
    const { userId } = req.params;
    const { oldPassword, newPassword } = req.body;
    
    if (!newPassword || newPassword.length < 3) {
        return res.status(400).json({ error: 'Новый пароль должен быть не менее 3 символов.' });
    }
    
    try {
        const { rows } = await pool.query('SELECT password FROM users WHERE users_id = $1', [userId]);
        if (rows.length === 0 || rows[0].password !== oldPassword) {
            return res.status(401).json({ error: 'Неверный старый пароль.' });
        }

        await pool.query('UPDATE users SET password = $1 WHERE users_id = $2', [newPassword, userId]);
        
        res.json({ message: 'Пароль успешно обновлен.' });
    } catch (error) {
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});

app.get('/api/users/:userId/orders', async (req, res) => {
    const { userId } = req.params;
    try {
        const { rows } = await pool.query(`
            SELECT 
                o.orders_id AS id, o.date, o.total_price, 
                o.delivery_address, TO_CHAR(o.delivery_date, 'YYYY-MM-DD') AS delivery_date, 
                so.title AS status_title, 
                so.status_orders_id AS status_id
            FROM orders o
            JOIN status_orders so ON o.status_orders_id = so.status_orders_id
            WHERE o.users_id = $1
            ORDER BY o.date DESC
        `, [userId]);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});

app.get('/api/users/:userId/orders/:orderId', async (req, res) => {
    const { userId, orderId } = req.params;
    try {
        const orderResult = await pool.query(`
            SELECT 
                o.orders_id AS id, o.date, o.total_price, 
                o.delivery_address, TO_CHAR(o.delivery_date, 'YYYY-MM-DD') AS delivery_date,
                so.title AS status_title, 
                m.title AS payment_method
            FROM orders o
            JOIN status_orders so ON o.status_orders_id = so.status_orders_id
            JOIN payment p ON p.orders_id = o.orders_id
            JOIN methods m ON p.methods_id = m.methods_id
            WHERE o.users_id = $1 AND o.orders_id = $2
        `, [userId, orderId]);
        
        if (orderResult.rowCount === 0) {
            return res.status(404).json({ error: 'Заказ не найден или не принадлежит пользователю.' });
        }
        
        const itemsResult = await pool.query(`
            SELECT 
                oi.quantity, oi.price, p.title AS product_name, p.image
            FROM order_items oi
            JOIN products p ON oi.products_id = p.products_id
            WHERE oi.orders_id = $1
        `, [orderId]);
        
        res.json({ 
            order: orderResult.rows[0], 
            items: itemsResult.rows 
        });

    } catch (error) {
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});

app.get('/api/categories', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT category_id AS id, title_category AS name_category, description FROM category ORDER BY title_category');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: 'Server error', details: error.message || 'No details available' });
  }
});

app.get('/api/brands', async (req, res) => {
    try {
        const { rows } = await pool.query('SELECT brand_id AS id, title_brand AS title FROM brand ORDER BY title');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});

app.get('/api/gender', async (req, res) => {
    try {
        const { rows } = await pool.query('SELECT gender_id AS id, name AS title FROM gender ORDER BY title');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
