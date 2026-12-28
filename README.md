# People directory — HTML, JavaScript, Node.js, and MySQL

A user directory demonstrating create, retrieve, update, and delete (CRUD) operations. The frontend is plain HTML and JavaScript, the API runs on Express with CORS support, and MySQL2 connects to MySQL. Registration and directory management have separate pages connected by shared navigation.

## Requirements

- Node.js 18 or newer
- MySQL 8 or a compatible MySQL server
- A MySQL account with `SELECT`, `INSERT`, `UPDATE`, and `DELETE` permissions on the existing users table

## 1. Install Node dependencies

From the project directory, run:

```powershell
npm install
```

The required npm packages (`express`, `cors`, and `mysql2`) are declared in `package.json`.

## 2. Configure the existing MySQL database

The server uses the existing `users` table; it does **not** create a second table or alter your schema. The table must contain `id`, `firstname`, `lastname`, `email`, and `password` columns. `id` should be the primary key, and `password` must be able to hold at least 73 characters for a password hash (255 characters is recommended). Add a unique index on `email` so the database can prevent duplicate registrations.

If you still need to create the database itself or a restricted database account, connect to MySQL as an administrator and run the relevant statements below. Skip database creation if you already have it, and use your existing database account if preferred:

```sql
CREATE DATABASE crud_task
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

CREATE USER 'crud_app'@'localhost' IDENTIFIED BY 'replace-with-a-strong-password';
GRANT SELECT, INSERT, UPDATE, DELETE
    ON crud_task.* TO 'crud_app'@'localhost';
```

At startup, Node checks that it can see the expected columns in `users`. If the table or a required column is missing, it reports the database error and stops; it will not create or replace your table.

For a local development setup, you can instead use an existing MySQL account. The server defaults to `localhost:3306`, user `root`, an empty password, and database `crud_task`. Set environment variables in PowerShell to use different connection details:

```powershell
$env:DB_HOST = "localhost"
$env:DB_PORT = "3306"
$env:DB_USER = "crud_app"
$env:DB_PASSWORD = "replace-with-a-strong-password"
$env:DB_NAME = "crud_task"
```

Keep real database credentials out of source control. Environment variables set this way apply to that PowerShell window.

## 3. Start the backend and open the app

Start Express and the MySQL connection:

```powershell
node server.js
```

When the database is ready, the server prints its address. Open **<http://localhost:3000/>** in a browser. This serves `index.html` and its JavaScript from the same origin as the API. Do not open `index.html` directly as a `file://` URL: browser security and the relative API paths require the page to be served by Node.

Stop the server with `Ctrl+C`. You can also start it with `npm start`.

## 4. Use the app

The app has two connected pages:

- **Registration (`index.html`):** enter first name, last name, email, and a password of 8–128 characters. A strength indicator and show/hide control help while entering the password.
- **Directory (`users.html`):** search by name, email, or ID; sort by newest, first name, last name, or email; copy an email; edit a profile in a dialog; or delete it after confirmation.
- Use the top navigation or **Add someone** link to switch between pages. Both are served by Node on the same origin, so page links and relative API calls work without hard-coded host names.

The interface shows loading, success, validation, and server/network error messages. Passwords are never returned by the API or displayed in the directory.

## Data flow and validation

1. The browser validates required inputs, email format, and password length. JavaScript keeps the retrieved user list in page memory and serializes form values as JSON; it does not save passwords in browser storage.
2. Express parses JSON request bodies and validates field types and limits again. Names are trimmed, email addresses are trimmed and lowercased, and duplicate email addresses return HTTP `409`.
3. Passwords are salted and hashed with Node's `scrypt` before being written. SQL statements use placeholders, and API responses include only the user's ID, name, and email.
4. MySQL persists records in the existing `users` table. The `password` column stores a salted hash for passwords created or changed through this app. Previously stored password values are not automatically migrated.

## API reference

All endpoints are served from the same origin as the frontend. Successful and unsuccessful API responses are JSON.

CORS is enabled for the local server origins (`localhost` and `127.0.0.1` on the configured port). To allow additional API client origins, set `CORS_ORIGIN` to a comma-separated list of exact origins, for example `$env:CORS_ORIGIN = "http://localhost:5500,https://app.example.test"`. Keep this list limited to trusted origins.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/users` | Create a user. Requires `firstname`, `lastname`, `email`, and `password`. |
| `GET` | `/api/users` | Retrieve users as `{ "users": [...] }`. Password hashes are excluded. |
| `PUT` | `/api/users/:id` | Update first name, last name, and email; optionally update the password. |
| `DELETE` | `/api/users/:id` | Delete a user. |

Validation failures return `400`, duplicate email returns `409`, missing users return `404`, and unexpected server/database errors return JSON with an appropriate HTTP error status. Invalid JSON is also reported as a JSON `400` response.

Example create request:

```json
{
  "firstname": "Alex",
  "lastname": "Morgan",
  "email": "alex@example.com",
  "password": "a-long-password"
}
```

## Troubleshooting

- **Connection refused / database startup error:** check that MySQL is running, the database exists, and `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` are correct.
- **Cannot load or modify users:** confirm the browser is using `http://localhost:3000/` and check the Node terminal for database errors.
- **Port already in use:** choose another available port before starting, for example `$env:PORT = "3001"`, and then open `http://localhost:3001/`.
