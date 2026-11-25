// ***********************************************************
// ********* Склад - логика на страницата (frontend) *********
// ***********************************************************


// ------------ Настройки и състояние ------------
const API_URL = '/api/products';
let products = [];          // всички продукти, получени от сървъра
let editingId = null;       // id на продукта, който редактираме (null = добавяме нов)


// ------------ Елементи от страницата (DOM) ------------
const form = document.querySelector("#product-form");
const formTitle = document.querySelector('#form-title');
const saveBtn = document.querySelector('#save-btn');
const cancelBtn = document.querySelector('#cancel-btn');
const nameInput = document.querySelector('#name');
const categoryInput = document.querySelector('#category');
const quantityInput = document.querySelector('#quantity');
const priceInput = document.querySelector('#price');
const minQuantityInput = document.querySelector('#min-quantity');
const categoryListInput = document.querySelector('#category-list');

const searchInput = document.querySelector('#search');
const categoryFilter = document.querySelector('#category-filter');
const lowOnlyCheckBox = document.querySelector('#low-only');

const tableBody = document.querySelector('#products-body');
const messageBox = document.querySelector('#message');

const statProducts = document.querySelector('#stat-products');
const statItems = document.querySelector('#stat-items');
const statValue = document.querySelector('#stat-value');
const statLow = document.querySelector('#stat-low');


// ------------ Помощни функции ------------
// Форматиране на число като цена 12.5 -> "12.50 €"
function formatPrice(value) {
    return value.toFixed(2) + ' €';
}

// Проверка на наличност дали е под минималната
function isLowStock(product) {
    return product.quantity < product.min_quantity;
}

// Защита от XSS: превръща текста в безопасен HTML ("<b>" -> "&lt;b&gt;")
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Показва кратко съобщение в долния десен ъгъл за 3 секунди
let messageTimer;
function showMessage(text, type = 'success') {
    messageBox.textContent = text;
    messageBox.className = 'message ' + type // махаме 'хидден', добавяме типа
    clearTimeout(messageTimer);
    messageTimer = setTimeout(() => messageBox.classList.add('hidden'), 3000);
}


// ------------ AJAX - комуникация със сървъра ------------
// Изпраща заявка към сървъра и връща отговора като JS обект
// Ако сървърът върне грешка - хвърля Error с текста от сървъра
async function request(url, method = 'GET', data) {
    const options = {
        method: method,
        headers: { 'Content-Type': 'application/json' },
    };

    if (data) {
        options.body = JSON.stringify(data); // JS обект -> JSON текст
    }

    const response = await fetch(url, options);
    const result = await response.json() // JSON текст -> JS обект

    if (!response.ok) {
        throw new Error(result.error || 'Възникна грешка.');
    }

    return result;
}

// ------------ Работа с продуктите ------------
// Взима продуктите от сървъра и обновява страницата
async function loadProducts() {
    try {
        products = await request(API_URL);
        render();
    } catch (error) {
        showMessage(error.message, 'error');
    }
}

// Обновява всичко, което се вижда на страницата
function render() {
    renderTable(products);
}

// Рисува редовете на таблицата от масив с продукти
function renderTable(list) {
    if (list.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="6" class="empty">Няма продукти за показване.</td></tr>'
        return;
    }

    tableBody.innerHTML = list
    .map( (p) => `
        <tr class="${isLowStock(p) ? 'low': ''}">
            <td>${escapeHtml(p.name)}</td>
            <td>${escapeHtml(p.category)}</td>
            <td>
                <div class="qty">
                    <button class="btn btn-small" data-action="minus" data-id="${p.id}">-</button>
                    <span class="qty-value">${p.quantity}</span>
                    <button class="btn btn-small" data-action="plus" data-id="${p.id}">+</button>
                </div>
            </td>
            <td>${formatPrice(p.price)}</td>
            <td>${formatPrice(p.price * p.quantity)}</td>
            <td>
                <div class="actions">
                    <button class="btn btn-small" data-action="edit" data-id="${p.id}">Редакция</button>
                    <button class="btn btn-small btn-danger" data-action="delete" data-id="${p.id}">Изтрий</button>
                </div>
            </td>
        </tr>
    `).join('');
}

// ------------ СТАРТ ------------
// При стартиране на страницата зареждаме продуктите от сървъра
loadProducts();