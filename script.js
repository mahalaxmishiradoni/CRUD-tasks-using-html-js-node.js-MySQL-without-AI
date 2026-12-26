function validateForm() {
    /*console.log(document.getElementById("FIRSTNAME").value);
return false; // Prevent form submission for demonstration purposes*/

const userdata ={
  firstname :document.getElementById("FIRSTNAME").value,
 lastname : document.getElementById("LASTNAME").value,
 email : document.getElementById("emailID").value,
 password : document.getElementById("password").value,
}
console.log(userdata);
return false;
const response = fetch('http://localhost:3000/register',{
    method: 'POST',
    headers: {
        'Content-Type': 'application/json'
    },
    body: JSON.stringify(userdata)
})
const result = response.json();
console.log(result);

}
