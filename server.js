// server.js - уеб сървър и REST API
const express = require('express');
const path = require('node:path');
const db = require('./db');

const app = express();
const PORT = 3000;

// Middleware - изпълняват се преди всеки маршрут
app.use(express.json()); // превръща JSON тялото на заявката в обект req.body
app.use(express.static(path.join(__dirname, 'public'))); // връща файловете от папка public

// GET /api/products - всички продукти
app.get('/api/products', (request, response) => {
    const products = db.prepare('SELECT * FROM products ORDER BY name').all();
    response.json(products);
});

// Помоща функция: намира продукт по id и връща undefined ако го няма
function findProduct(id) {
    return db.prepare('SELECT * FROM products WHERE id = ?').get(id);
}

// GET /api/products/:id - връща продукт по код
app.get('/api/products/:id', (request, response) => {
    const product = findProduct(request.params.id);
    if (!product) {
        return response.status(404).json({error:'Продуктът не е намерен.'});
    }
    response.json(product);
});

// Винаги накрая ще стартираме на сървъра
app.listen(PORT, () => {
    console.log(`Сървърът работи на http://localhost:${PORT}`);
});
