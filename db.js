// db.js - връзка с базата данни SQLite
const {DatabaseSync} = require('node:sqlite');
const path = require('node:path');

// Отваряме файл за базата sklad.db и ако го няма SQLite ще го създава автоматично
const db = new DatabaseSync(path.join(__dirname, 'sklad.db'));


db.exec(`
    CREATE TABLE IF NOT EXISTS products
    (
        id              INTEGER PRIMARY KEY AUTOINCREMENT,
        name            TEXT NOT NULL,
        category        TEXT NOT NULL,
        quantity        INTEGER NOT NULL DEFAULT 0,
        price           REAL NOT NULL DEFAULT 0,
        min_quantity    INTEGER NOT NULL DEFAULT 5
    )
`)

// Ако таблицата е празна ще добавяме примерни продукти
const {count} = db.prepare('SELECT COUNT(*) AS count FROM products').get(); 
if(count  === 0) {
    const insertQuery = db.prepare('INSERT INTO products (name, category, quantity, price, min_quantity) VALUES(?, ?, ?, ?, ?)');
    
    // тук ще имаме масив с продукти на ред
    const sampleProductsArray = [
        ['Лаптоп Lenovo'            , 'Електроника', 12, 699.99, 3],
        ['Настолен компютър Acer'   , 'Електроника', 24, 1599.99, 10],
        ['Безжична мишка'           , 'Електроника', 40, 12.50, 1],
        ['Офис стол'                , 'Мебели', 17, 96.00, 10],
        ['Маса'                     , 'Мебели', 12, 500.00, 3],
        ['Гардероб'                 , 'Мебели', 10, 949.99, 1],
        ['Бюро'                     , 'Мебели', 31, 630.00, 4],
        ['Химикал (син)'            , 'Канцеларски материали', 50, 0.50, 1],
        ['Химикал (черен)'          , 'Канцеларски материали', 54, 0.50, 1],
        ['Химикал (червен)'         , 'Канцеларски материали', 47, 0.50, 1],
        ['Тетрадка A4'              , 'Канцеларски материали', 21, 1.20, 20],
    ] 

    sampleProductsArray.forEach((product) => insertQuery.run(...product));
    console.log('Добавени са примерни продукти в базата');
}


// Изнасяме връзката, за да я ползваме в сървъра (server.js)
module.exports = db;