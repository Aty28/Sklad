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
        options.body = escapeHtml(JSON.stringify(data)); // JS обект -> JSON текст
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
    renderTable(getFilteredProducts());
    renderStats();
    renderCategories();
}

// Рисува редовете на таблицата от масив с продукти
function renderTable(list) {
    if (list.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="6" class="empty">Няма продукти за показване.</td></tr>';
        return;
    }

    tableBody.innerHTML = list
        .map((p) => `
        <tr class="${isLowStock(p) ? 'low' : ''}">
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

// Форма за добавяне и редакция
function getFormData() {
    return {
        name: nameInput.value.trim(),
        category: categoryInput.value.trim(),
        quantity: Number(quantityInput.value),
        price: Number(priceInput.value),
        min_quantity: Number(minQuantityInput.value),
    };
}

// връща формата в начално състояние (режим "Нов продукт")
function resetForm() {
    form.reset();
    editingId = null;
    formTitle.textContent = "Нов продукт";
    saveBtn.textContent = 'Добави';
    cancelBtn.classList.add('hidden');
}


// ------------ бутони в таблицата ------------ 
// Събитие "submit" - натискане на бутон добави/запис
form.addEventListener('submit', async (event) => {
    event.preventDefault(); // спираме презареждането на страницата
    const data = getFormData();

    try {
        if (editingId === null) {
            await request(`${API_URL}/`, 'POST', data);
            showMessage('Продуктът е добавен.');
        } else {
            await request(`${API_URL}/${editingId}`, 'PUT', data);
            showMessage('Промените са запазени.')
        }
    } catch (error) {
        showMessage(error.message, 'error');
    }
});

// бутон за "Отказ" 
cancelBtn.addEventListener('click', resetForm);

// попълване на формата с данните на рподукта и я превключва в режим на редакция
function startEdit(id) {
    const product = products.find((p) => p.id === id);
    if (!product) return;

    editingId = id;
    nameInput.value = product.name;
    categoryInput.value = product.category;
    quantityInput.value = product.quantity;
    priceInput.value = product.price;
    minQuantityInput.value = product.min_quantity;
    formTitle.textContent = 'Редакция на продукт';
    saveBtn.textContent = 'Запази';
    cancelBtn.classList.remove('hidden');
    nameInput.focus();
}

// Изтриване на продукт
async function deleteProduct(id) {
    const product = products.find((p) => p.id === id);
    if (!confirm(`Да изтрия ли "${product.name}"?`)) return;

    try {
        await request(`${API_URL}/${id}`, 'DELETE');
        showMessage('Продуктът е изтрит.');
        if (editingId === id) resetForm();
        await loadProducts();
    } catch (error) {
        showMessage(error.message, 'error');
    }
}

// променя количеството с +1 или -1 за доставка или продажба
async function changeQuantity(id, change) {
    try {
        const updated = await request(`${API_URL}/${id}/quantity`, 'PATCH', { change });
        // ако същият продукт е отворен за редакция ще обновим и полето във формата
        if (editingId === id) quantityInput.value = updated.quantity;
        await loadProducts();
    } catch (error) {
        showMessage(error.message, 'error');
    }
}

// делефиране на събития: един слушател за 'click' върху цялата траблица
// по атрибутите data-action и data-id разбираме кой бутон е натиснат
tableBody.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return; //кликнато е извън бутон

    const id = Number(button.dataset.id);
    const action = button.dataset.action;
    if (action === 'edit') startEdit(id);
    else if (action === 'delete') deleteProduct(id);
    else if (action === 'plus') changeQuantity(id, 1);
    else if (action === 'minus') changeQuantity(id, -1);
});

// ------------ статистика, категории и филтри ------------ 
function renderStats() {
    const totalItems = products.reduce((sum, p) => sum + p.quantity, 0);
    const totalValue = products.reduce((sum, p) => sum + p.quantity * p.price, 0);
    const lowCount = products.filter(isLowStock).length;

    statProducts.textContent = products.length;
    statItems.textContent = totalItems;
    statValue.textContent = formatPrice(totalValue);
    statLow.textContent = lowCount;
}

// попълване на категориите във филтъра и в подсказките на формата
function renderCategories() {
    const categories = [... new Set(products.map((p) => p.category))].sort();
    const selected = categoryFilter.value;

    categoryFilter.innerHTML = '<option value="">Всички категории</option>'
    categoryListInput.innerHTML = '';
    categories.forEach((category) => {
        categoryFilter.append(new Option(category, category));
        categoryListInput.append(new Option(category, category));
    });

    if (categories.includes(selected)) categoryFilter.value = selected;
}

// връща продуктите, които отговарят на търсенето и филтрите
function getFilteredProducts() {
    const search = searchInput.value.trim().toLowerCase();
    const category = categoryFilter.value;
    const lowOnly = lowOnlyCheckBox.checked;

    return products.filter((p) => {
        if (search && !p.name.toLowerCase().includes(search)) return false;
        if (category && p.category !== category) return false;
        if (lowOnly && !isLowStock(p)) return false;
        return true;
    });
}

// при всяка промяна на филтрите рисуваме страницата наново
searchInput.addEventListener('input', render);
categoryFilter.addEventListener('change', render);
lowOnlyCheckBox.addEventListener('change', render);

// ------------ СТАРТ ------------
// При стартиране на страницата зареждаме продуктите от сървъра
loadProducts();