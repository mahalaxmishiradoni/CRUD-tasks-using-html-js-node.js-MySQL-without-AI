const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const { randomBytes, scrypt: scryptCallback } = require('node:crypto');
const path = require('node:path');
const { promisify } = require('node:util');

const app = express();
const scrypt = promisify(scryptCallback);
const port = Number(process.env.PORT || 3000);
const corsOrigins = [
    `http://localhost:${port}`,
    `http://127.0.0.1:${port}`,
    ...(process.env.CORS_ORIGIN || '').split(',').map((origin) => origin.trim()).filter(Boolean)
];
const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'crud_task',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

app.use(cors({ origin: corsOrigins }));
app.use(express.json({ limit: '10kb' }));

app.get(['/', '/index.html'], (_req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/script.js', (_req, res) => {
    res.sendFile(path.join(__dirname, 'script.js'));
});

app.get('/users.html', (_req, res) => {
    res.sendFile(path.join(__dirname, 'users.html'));
});

app.get('/users.js', (_req, res) => {
    res.sendFile(path.join(__dirname, 'users.js'));
});

function validateName(value, label) {
    if (typeof value !== 'string' || value.trim().length === 0 || value.trim().length > 80) {
        return `${label} must contain between 1 and 80 characters`;
    }
    return null;
}

function validateEmail(value) {
    if (typeof value !== 'string') return 'Email address is required';
    const email = value.trim();
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return 'Enter a valid email address';
    }
    return null;
}

function validatePassword(value, required) {
    if (value === undefined && !required) return null;
    if (typeof value !== 'string' || value.length < 8 || value.length > 128) {
        return 'Password must contain between 8 and 128 characters';
    }
    return null;
}

function validateUser(body, isUpdate) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return { error: 'Request body must be a JSON object' };
    }

    const firstname = validateName(body.firstname, 'First name');
    const lastname = validateName(body.lastname, 'Last name');
    const email = validateEmail(body.email);
    const password = validatePassword(body.password, !isUpdate);
    const error = firstname || lastname || email || password;
    if (error) return { error };

    return {
        value: {
            firstname: body.firstname.trim(),
            lastname: body.lastname.trim(),
            email: body.email.trim().toLowerCase(),
            password: body.password
        }
    };
}

function parseId(value) {
    if (!/^[1-9]\d*$/.test(value)) return null;
    const id = Number(value);
    return Number.isSafeInteger(id) ? id : null;
}

async function hashPassword(password) {
    const salt = randomBytes(16);
    const derivedKey = await scrypt(password, salt, 32);
    return `scrypt$${salt.toString('base64url')}$${derivedKey.toString('base64url')}`;
}

function handleDatabaseError(error, res) {
    if (error.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ message: 'An account with this email address already exists' });
    }
    throw error;
}

app.post('/api/users', async (req, res) => {
    const validation = validateUser(req.body, false);
    if (validation.error) return res.status(400).json({ message: validation.error });

    try {
        const passwordHash = await hashPassword(validation.value.password);
        const [result] = await pool.execute(
            'INSERT INTO users (firstname, lastname, email, password) VALUES (?, ?, ?, ?)',
            [validation.value.firstname, validation.value.lastname, validation.value.email, passwordHash]
        );
        return res.status(201).json({
            message: 'User created successfully',
            user: {
                id: result.insertId,
                firstname: validation.value.firstname,
                lastname: validation.value.lastname,
                email: validation.value.email
            }
        });
    } catch (error) {
        return handleDatabaseError(error, res);
    }
});

app.get('/api/users', async (_req, res) => {
    const [rows] = await pool.execute(
        'SELECT id, firstname, lastname, email FROM users ORDER BY id DESC'
    );
    return res.json({ users: rows });
});

app.put('/api/users/:id', async (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ message: 'User ID must be a positive integer' });

    const validation = validateUser(req.body, true);
    if (validation.error) return res.status(400).json({ message: validation.error });

    try {
        const [existing] = await pool.execute('SELECT id FROM users WHERE id = ?', [id]);
        if (existing.length === 0) return res.status(404).json({ message: 'User not found' });

        if (validation.value.password === undefined) {
            await pool.execute(
                'UPDATE users SET firstname = ?, lastname = ?, email = ? WHERE id = ?',
                [validation.value.firstname, validation.value.lastname, validation.value.email, id]
            );
        } else {
            const passwordHash = await hashPassword(validation.value.password);
            await pool.execute(
                'UPDATE users SET firstname = ?, lastname = ?, email = ?, password = ? WHERE id = ?',
                [validation.value.firstname, validation.value.lastname, validation.value.email, passwordHash, id]
            );
        }

        return res.json({
            message: 'User updated successfully',
            user: {
                id,
                firstname: validation.value.firstname,
                lastname: validation.value.lastname,
                email: validation.value.email
            }
        });
    } catch (error) {
        return handleDatabaseError(error, res);
    }
});

app.delete('/api/users/:id', async (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ message: 'User ID must be a positive integer' });

    const [result] = await pool.execute('DELETE FROM users WHERE id = ?', [id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: 'User not found' });
    return res.json({ message: 'User deleted successfully' });
});

app.use('/api', (_req, res) => {
    res.status(404).json({ message: 'API endpoint not found' });
});

app.use((error, _req, res, _next) => {
    if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
        return res.status(400).json({ message: 'Request body must contain valid JSON' });
    }
    console.error('Request failed:', error.message);
    return res.status(500).json({ message: 'An unexpected server error occurred' });
});

async function startServer() {
    await pool.query('SELECT id, firstname, lastname, email, password FROM users LIMIT 0');

    app.listen(port, () => {
        console.log(`Connected to the existing users table. Server is running at http://localhost:${port}`);
    });
}

startServer().catch((error) => {
    console.error('Unable to connect to the database or find the expected users table and columns:', error.message);
    process.exit(1);
});
