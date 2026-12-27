
const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

const db = mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'crud_task'
});

db.connect((err) => {
    if (err) {
        console.error('Unable to connect to MySQL:', err.message);
    } else {
        console.log('Connected to MySQL database');
    }
});

app.post('/register', (req, res) => {
    const { firstname, lastname, email, password } = req.body;

    if (!firstname || !lastname || !email || !password) {
        return res.status(400).json({ message: 'All fields are required' });
    }

    const insertSql = 'INSERT INTO users (firstname, lastname, email, password) VALUES (?, ?, ?, ?)';

    db.query(insertSql, [firstname.trim(), lastname.trim(), email.trim(), password], (err) => {
        if (err) {
            console.error('Database error:', err.message);
            return res.status(500).json({ message: 'Unable to register user' });
        }

        return res.status(201).json({ message: 'User registered successfully' });
    });
});

app.get('/api/users', (req, res) => {
    const selectSql = 'SELECT id, firstname, lastname, email FROM users';

    db.query(selectSql, (err, rows) => {
        if (err) {
            console.error('Database error:', err.message);
            return res.status(500).json({ message: 'Unable to retrieve users' });
        }

        return res.json(rows);
    });
});

app.get('/', (req, res) => {
    res.sendFile(__dirname + '/index.html');
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
    console.log(`Server is running http://localhost:${port}`);
});