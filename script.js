const form = document.getElementById('userForm');
const passwordInput = document.getElementById('password');
const togglePassword = document.getElementById('togglePassword');
const strengthLabel = document.getElementById('strengthLabel');
const strengthBars = document.getElementById('strengthBars');
const submitButton = document.getElementById('submitButton');
const statusMessage = document.getElementById('status');
const successCard = document.getElementById('successCard');
const successMessage = document.getElementById('successMessage');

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

function updatePasswordStrength() {
    const password = passwordInput.value;
    let strength = 0;
    if (password.length >= 8) strength = 1;
    if (password.length >= 12) strength = 2;
    if (password.length >= 8 && /[a-z]/.test(password) && /[A-Z]/.test(password) && /\d/.test(password)) strength = 3;
    if (strength === 3 && /[^a-zA-Z0-9]/.test(password)) strength = 4;

    strengthBars.dataset.strength = String(strength);
    strengthLabel.textContent = password.length === 0
        ? 'Use 8 or more characters'
        : ['Too short', 'Getting started', 'A good start', 'Strong password', 'Excellent password'][strength];
}

togglePassword.addEventListener('click', () => {
    const isVisible = passwordInput.type === 'text';
    passwordInput.type = isVisible ? 'password' : 'text';
    togglePassword.textContent = isVisible ? 'Show' : 'Hide';
    togglePassword.setAttribute('aria-pressed', String(!isVisible));
});

passwordInput.addEventListener('input', updatePasswordStrength);

form.addEventListener('input', () => {
    successCard.hidden = true;
});

form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const payload = {
        firstname: form.elements.firstname.value.trim(),
        lastname: form.elements.lastname.value.trim(),
        email: form.elements.email.value.trim(),
        password: passwordInput.value
    };

    submitButton.disabled = true;
    submitButton.textContent = 'Creating profile…';
    statusMessage.className = 'status';
    statusMessage.textContent = 'Saving your new profile…';
    successCard.hidden = true;

    try {
        const result = await apiRequest('/api/users', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        successMessage.textContent = `${result.user.firstname} is now in your people directory.`;
        successCard.hidden = false;
        form.reset();
        updatePasswordStrength();
        statusMessage.textContent = result.message;
        statusMessage.className = 'status success';
    } catch (error) {
        statusMessage.textContent = error.message;
        statusMessage.className = 'status error';
    } finally {
        submitButton.disabled = false;
        submitButton.innerHTML = 'Create profile <span aria-hidden="true">↗</span>';
    }
});
