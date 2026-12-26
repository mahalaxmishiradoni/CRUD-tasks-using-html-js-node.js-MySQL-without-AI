
const express = require('express');
const MySQL = require('mysql2');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));
const db = MySQL.createConnection({
    host: 'localhost',
    user: 'root',
    password: '', 
    database: 'crud_task'
});
db.connect((err)=>{
    if (err) {
        throw err;
    }
         console.log('connected to MySQL database');
    
    
});
app.post('/register', (req, res) => {
const { firstname, lastname, email, password } = req.body;   
const inssql = 'INSERT INTO users (firstname, lastname, email, password) VALUES (?, ?, ?, ?)';


db.query(inssql,[firstname, lastname, email, password],(err, result) => {
if (err) {
    console.error('Error');

    return res.status(500).json({ message: err.message });

    }else {
        res.json({ message: 'User registered successfully' });
    }
});
});
app.get('/', (req, res) => {
    res.sendFile(__dirname + '/index.html');
});
app.listen(3000, () => {
    console.log('Server is running http://localhost:3000');
});