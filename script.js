
function validateForm() {
    const userdata = {
        firstname: document.getElementById("FIRSTNAME").value,
        lastname: document.getElementById("LASTNAME").value,
        email: document.getElementById("emailID").value,
        password: document.getElementById("password").value,
    };

    console.log(userdata);

    fetch('http://localhost:3000/register', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(userdata)
    })
    .then(response => response.json())
    .then(result => {
        console.log(result);
        alert(result.message);
    })
    .catch(error => {
        console.log(error);
        alert('Something went wrong');
    });

    return false;
}
