const searchInput = document.getElementById('searchInput');
const sortSelect = document.getElementById('sortSelect');
const refreshButton = document.getElementById('refreshButton');
const statusMessage = document.getElementById('status');
const peopleGrid = document.getElementById('peopleGrid');
const totalUsers = document.getElementById('totalUsers');
const visibleUsers = document.getElementById('visibleUsers');
const editDialog = document.getElementById('editDialog');
const editForm = document.getElementById('editForm');
const editPassword = document.getElementById('editPassword');
const editStatus = document.getElementById('editStatus');
const saveEdit = document.getElementById('saveEdit');

let users = [];
let editingUserId = null;

async function apiRequest(path, options) {
    let response;
    try {
        response = await fetch(path, options);
    } catch {
        throw new Error('Could not reach the server. Make sure node server.js is running.');
    }

    let result;
    try {
        result = await response.json();
    } catch {
        throw new Error('The server returned an invalid response. Please try again.');
    }

    if (!response.ok) {
        throw new Error(result.message || `Request failed (${response.status}).`);
    }
    return result;
}

function showStatus(message, kind) {
    statusMessage.textContent = message;
    statusMessage.className = `status${kind ? ` ${kind}` : ''}`;
}

function createEmptyState(title, message, actionLabel) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    const icon = document.createElement('span');
    icon.className = 'empty-illustration';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = '✳';
    const heading = document.createElement('h3');
    heading.textContent = title;
    const description = document.createElement('p');
    description.textContent = message;
    empty.append(icon, heading, description);

    if (actionLabel) {
        const action = document.createElement('a');
        action.className = 'button button-primary';
        action.href = '/';
        action.textContent = actionLabel;
        empty.append(action);
    }
    return empty;
}

function filteredUsers() {
    const query = searchInput.value.trim().toLowerCase();
    const matches = users.filter((user) =>
        [user.id, user.firstname, user.lastname, user.email]
            .some((value) => String(value ?? '').toLowerCase().includes(query))
    );
    const sort = sortSelect.value;

    return matches.sort((first, second) => {
        if (sort === 'newest') return Number(second.id) - Number(first.id);
        return String(first[sort] ?? '').localeCompare(String(second[sort] ?? ''), undefined, {
            sensitivity: 'base',
            numeric: true
        });
    });
}

function createAction(label, icon, className, onClick) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `icon-button${className ? ` ${className}` : ''}`;
    button.textContent = icon;
    button.title = label;
    button.setAttribute('aria-label', label);
    button.addEventListener('click', onClick);
    return button;
}

function renderUsers() {
    const visible = filteredUsers();
    totalUsers.textContent = String(users.length);
    visibleUsers.textContent = String(visible.length);
    peopleGrid.replaceChildren();

    if (users.length === 0) {
        peopleGrid.append(createEmptyState(
            'A fresh start',
            'Your directory is ready for its first profile.',
            'Create the first profile'
        ));
        return;
    }

    if (visible.length === 0) {
        const empty = createEmptyState('No matches just yet', 'Try another name, email or ID.', null);
        const clearButton = document.createElement('button');
        clearButton.className = 'button button-quiet';
        clearButton.type = 'button';
        clearButton.textContent = 'Clear search';
        clearButton.addEventListener('click', () => {
            searchInput.value = '';
            renderUsers();
            searchInput.focus();
        });
        empty.append(clearButton);
        peopleGrid.append(empty);
        return;
    }

    visible.forEach((user) => {
        const card = document.createElement('article');
        card.className = 'person-card';

        const avatar = document.createElement('span');
        avatar.className = 'avatar';
        avatar.dataset.tone = String(Math.abs(Number(user.id) || 0) % 6);
        avatar.setAttribute('aria-hidden', 'true');
        avatar.textContent = `${user.firstname?.[0] || ''}${user.lastname?.[0] || ''}`.toUpperCase() || '?';

        const details = document.createElement('div');
        details.className = 'person-details';
        const name = document.createElement('h3');
        name.className = 'person-name';
        name.textContent = `${user.firstname} ${user.lastname}`;
        const email = document.createElement('p');
        email.className = 'person-email';
        email.textContent = user.email;
        const id = document.createElement('span');
        id.className = 'person-id';
        id.textContent = `PROFILE #${user.id}`;
        details.append(name, email, id);

        const actions = document.createElement('div');
        actions.className = 'person-actions';
        actions.append(
            createAction(`Copy email for ${user.firstname}`, '⧉', '', async () => {
                try {
                    await navigator.clipboard.writeText(user.email);
                    showStatus(`Copied ${user.email}`, 'success');
                } catch {
                    showStatus('Could not copy the email address. Check browser clipboard permissions.', 'error');
                }
            }),
            createAction(`Edit ${user.firstname} ${user.lastname}`, '✎', '', () => openEdit(user)),
            createAction(`Delete ${user.firstname} ${user.lastname}`, '×', 'delete', () => deleteUser(user))
        );
        card.append(avatar, details, actions);
        peopleGrid.append(card);
    });
}

async function loadUsers() {
    refreshButton.disabled = true;
    showStatus('Gathering your people…');
    try {
        const result = await apiRequest('/api/users');
        if (!Array.isArray(result.users)) {
            throw new Error('The API returned an unexpected user list.');
        }
        users = result.users;
        renderUsers();
        showStatus('');
    } catch (error) {
        showStatus(error.message, 'error');
    } finally {
        refreshButton.disabled = false;
    }
}

function openEdit(user) {
    editingUserId = user.id;
    editForm.elements.firstname.value = user.firstname;
    editForm.elements.lastname.value = user.lastname;
    editForm.elements.email.value = user.email;
    editPassword.value = '';
    editStatus.textContent = '';
    editDialog.showModal();
    editForm.elements.firstname.focus();
}

function closeEdit() {
    editDialog.close();
    editForm.reset();
    editingUserId = null;
    editStatus.textContent = '';
}

editForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!editForm.reportValidity()) return;

    const payload = {
        firstname: editForm.elements.firstname.value.trim(),
        lastname: editForm.elements.lastname.value.trim(),
        email: editForm.elements.email.value.trim(),
        password: editPassword.value
    };
    if (payload.password === '') delete payload.password;

    saveEdit.disabled = true;
    saveEdit.textContent = 'Saving…';
    editStatus.textContent = '';
    try {
        const result = await apiRequest(`/api/users/${editingUserId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        closeEdit();
        await loadUsers();
        showStatus(result.message, 'success');
    } catch (error) {
        editStatus.textContent = error.message;
    } finally {
        saveEdit.disabled = false;
        saveEdit.textContent = 'Save changes';
    }
});

async function deleteUser(user) {
    const name = `${user.firstname} ${user.lastname}`;
    if (!window.confirm(`Remove ${name} from the directory? This cannot be undone.`)) return;

    showStatus(`Removing ${name}…`);
    try {
        const result = await apiRequest(`/api/users/${user.id}`, { method: 'DELETE' });
        await loadUsers();
        showStatus(result.message, 'success');
    } catch (error) {
        showStatus(error.message, 'error');
    }
}

searchInput.addEventListener('input', renderUsers);
sortSelect.addEventListener('change', renderUsers);
refreshButton.addEventListener('click', loadUsers);
document.getElementById('closeDialog').addEventListener('click', closeEdit);
document.getElementById('cancelEdit').addEventListener('click', closeEdit);
loadUsers();
