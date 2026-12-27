
function validateForm() {
    const userdata = {
        firstname: document.getElementById("FIRSTNAME").value.trim(),
        lastname: document.getElementById("LASTNAME").value.trim(),
        email: document.getElementById("emailID").value.trim(),
        password: document.getElementById("password").value,
    };

    fetch('http://localhost:3000/register', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(userdata)
    })
    .then(async response => {
        const result = await response.json();
        if (!response.ok) {
            throw new Error(result.message || 'Unable to register user');
        }
        return result;
    })
    .then(result => {
        alert(result.message);
        document.getElementById("regID").reset();
    })
    .catch(error => {
        alert(error.message || 'Something went wrong');
    });

    return false;
}
