// server.js - уеб сървър и REST API
const express = require('express');
const path = require('node:path');
const db = require('./db');
const { type } = require('node:os');
const { request } = require('node:http');

const app = express();
const PORT = 3000;

// Middleware - изпълняват се преди всеки маршрут
app.use(express.json()); // превръща JSON тялото на заявката в обект req.body
app.use(express.static(path.join(__dirname, 'public'))); // връща файловете от папка public

// Помоща функция: намира продукт по id и връща undefined ако го няма
function findProduct(id) {
    return db.prepare('SELECT * FROM products WHERE id = ?').get(id);
}

// Помощна функция: проверява данните за продукт
// Връща текст на грешката или null, ако всичко е наред
function validateProduct(body = {}) {
    const { name, category, quantity, price, min_quantity } = body;
    if (typeof name !== 'string' || name.trim() === '') {
        return 'Името е задължително.';
    }
    if (typeof category !== 'string' || category.trim() === '') {
        return 'Категорията е задължителна.';
    }
    if (!Number.isInteger(quantity) || quantity < 0) {
        return 'Количеството трябва да е цяло число, 0 или повече.';
    }
    if (typeof price !== 'number' || price <= 0) {
        return 'Цената трябва да е число, по-голямо от 0.';
    }
    if (!Number.isInteger(min_quantity) || min_quantity < 0) {
        return 'Минималното количество трябва да е цяло число, 0 или повече.';
    }
}

// **************************************************
// ******************** Маршрути ********************
// **************************************************

// GET /api/products - всички продукти
app.get('/api/products', (request, response) => {
    const products = db.prepare('SELECT * FROM products ORDER BY name').all();
    response.json(products);
});

// GET /api/products/:id - връща продукт по код
app.get('/api/products/:id', (request, response) => {
    const product = findProduct(request.params.id);
    if (!product) {
        return response.status(404).json({ error: 'Продуктът не е намерен.' });
    }
    response.json(product);
});

// POST /api/products - добавяне на нов продукт
app.post('/api/products', (request, response) => {
    const error = validateProduct(request.body);
    if (error) {
        return response.status(400).json({ error });
    }

    const { name, category, quantity, price, min_quantity } = request.body;
    const result = db.prepare('INSERT INTO products (name, category, quantity, price, min_quantity) VALUES (?, ?, ?, ?, ?)').run(name.trim(), category.trim(), quantity, price, min_quantity);

    response.status(201).json(findProduct(result.lastInsertRowid));
});

// PUT /api/products/:id - редакция на продукт
app.put('/api/products/:id', (request, response) => {
    const error = validateProduct(request.body);
    if (error) {
        return response.status(400).json({ error });
    }

    const { name, category, quantity, price, min_quantity } = request.body;
    const result = db.prepare('UPDATE products SET name = ?, category = ?, quantity = ?, price = ?, min_quantity = ? WHERE id = ?').run(name.trim(), category.trim(), quantity, price, min_quantity, request.params.id);

    if (result.changes === 0) {
        return response.status(404).json({ error: `Продуктът с код ${request.params.id} не е намерен.` });
    }

    response.json(findProduct(request.params.id));
});

// PATCH /api/products/:id/quantity - промяна на количеството ( + доставка / - продажба )
app.patch('/api/products/:id/quantity', (request, response) => {
    const change = request.body?.change;
    if (!Number.isInteger(change)) {
        return response.status(400).json({ error: 'Промяната трябва да е цяло число' });
    }

    const product = findProduct(request.params.id);
    if (!product) {
        return response.status(404).json({ error: `Продуктът с код ${request.params.id} не е намерен.` });
    }

    const newQuantity = product.quantity + change;
    if (newQuantity < 0) {
        return response.status(400).json({ error: 'Няма достатъчна наличност.' });
    }

    db.prepare('UPDATE products SET quantity = ? WHERE id = ?').run(newQuantity, request.params.id);
    response.json(findProduct(request.params.id));
});

// DELETE /api/products/:id - изтриване на продукт
app.delete('/api/products/:id', (request, response) => {
    const result = db.prepare('DELETE FROM products WHERE id = ?').run(request.params.id);
    if (result.changes === 0) {
        return response.status(404).json({ error: `Продуктът с код ${request.params.id} не е намерен.` });
    }
    response.json({ message: 'Продуктът е изтрит.' });
});

// Винаги накрая ще стартираме на сървъра
app.listen(PORT, () => {
    console.log(`Сървърът работи на http://localhost:${PORT}`);
});
