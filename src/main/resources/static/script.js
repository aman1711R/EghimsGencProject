// Function to update the copyright year in the footer
function updateCopyrightYear() {
	document.getElementById('current-year').textContent = new Date().getFullYear();
}

// Function to hide all main sections
function hideAllSections() {
	document.getElementById('welcome-section').classList.add('d-none');
	document.getElementById('register-section').classList.add('d-none');
	document.getElementById('login-section').classList.add('d-none');
}

// Function to set the active state in the navbar
function setActiveNavLink(activeId) {
	document.querySelectorAll('.navbar-nav .nav-link').forEach(link => {
		link.classList.remove('active');
		link.removeAttribute('aria-current');
	});
	const activeLink = document.getElementById(activeId);
	if (activeLink) {
		activeLink.classList.add('active');
		activeLink.setAttribute('aria-current', 'page');
	}
}

// Function to show a specific section
function showSection(sectionId, navLinkId) {
	hideAllSections();
	document.getElementById(sectionId).classList.remove('d-none');
	setActiveNavLink(navLinkId);
}

//Function to fetch and populate organizations 
async function populateOrganizations() {
	const selectElement = document.getElementById('reg-org-id');
	// Using the specified backend endpoint
	const apiUrl = '/organizations/getAll';

	// Clear existing options (except the default "Select...")
	while (selectElement.options.length > 1) {
		selectElement.remove(1);
	}

	try {
		const response = await fetch(apiUrl);

		if (!response.ok) {
			console.error(`Organization fetch error! Status: ${response.status}`);
			throw new Error('Could not fetch organizations from server.');
		}

		const organizations = await response.json();

		organizations.forEach(org => {
			const option = document.createElement('option');

			option.value = org.organizationId;
			option.textContent = `${org.organizationName} (${org.organizationId})`;
			selectElement.appendChild(option);
		});

		console.log('Organizations loaded successfully from backend.');

	} catch (error) {
		console.error('Failed to populate organizations dropdown:', error);

		const errorOption = document.createElement('option');
		errorOption.textContent = '❗ Error loading organizations. Please refresh.';
		errorOption.value = '';
		errorOption.disabled = true;
		selectElement.appendChild(errorOption);
	}
}


// Event Listeners for Navbar and Links
document.addEventListener('DOMContentLoaded', () => {
	updateCopyrightYear();

	populateOrganizations();


	// Navigation bar links
	document.getElementById('nav-welcome').addEventListener('click', (e) => {
		e.preventDefault();
		showSection('welcome-section', 'nav-welcome');
	});

	document.getElementById('nav-register').addEventListener('click', (e) => {
		e.preventDefault();
		showSection('register-section', 'nav-register');
	});

	document.getElementById('nav-login').addEventListener('click', (e) => {
		e.preventDefault();
		showSection('login-section', 'nav-login');
	});

	// Welcome Section 'Get Started' button 
	document.getElementById('start-register-btn').addEventListener('click', (e) => {
		e.preventDefault();
		showSection('register-section', 'nav-register');
	});


	// Links between forms
	document.getElementById('link-to-login').addEventListener('click', (e) => {
		e.preventDefault();
		showSection('login-section', 'nav-login');
	});

	document.getElementById('link-to-register').addEventListener('click', (e) => {
		e.preventDefault();
		showSection('register-section', 'nav-register');
	});


	//Show/Hide Password functionality
	document.querySelectorAll('.password-toggle').forEach(toggle => {
		toggle.addEventListener('click', function() {
			const targetId = this.getAttribute('data-target');
			const passwordInput = document.getElementById(targetId);
			const icon = this.querySelector('i');

			if (passwordInput.type === 'password') {
				passwordInput.type = 'text';
				icon.classList.remove('fa-eye-slash');
				icon.classList.add('fa-eye');
			} else {
				passwordInput.type = 'password';
				icon.classList.remove('fa-eye');
				icon.classList.add('fa-eye-slash');
			}
		});
	});


	// Registration Form Submission with FETCH API 
	document.getElementById('registration-form').addEventListener('submit', function(e) {
		e.preventDefault();

		const form = this;
		const password = document.getElementById('reg-password').value.trim();
		const confirmPassword = document.getElementById('reg-confirm-password').value.trim();
		const confirmPasswordInput = document.getElementById('reg-confirm-password');
		const feedback = document.getElementById('password-match-feedback');

		if (password !== confirmPassword) {
			confirmPasswordInput.classList.add('is-invalid');
			feedback.classList.remove('d-none');
			Swal.fire({
				icon: 'error',
				title: 'Error',
				text: 'Passwords do not match!'
			});
			return;
		} else {
			confirmPasswordInput.classList.remove('is-invalid');
			confirmPasswordInput.classList.add('is-valid');
			feedback.classList.add('d-none');
		}

		const employeeData = {
			name: document.getElementById('reg-name').value,
			email: document.getElementById('reg-email').value,
			phone: document.getElementById('reg-phone').value,
			address: document.getElementById('reg-address').value,
			designation: document.getElementById('reg-designation').value,
			dob: document.getElementById('reg-dob').value,
			password: password,
			confirmPassword: password,
			organization: {
				organizationId: parseInt(document.getElementById('reg-org-id').value)
			}
		};

		console.log('Registration Payload:', employeeData);

		// Send Data using FETCH API
		fetch("/employees/register", {
			method: "POST",
			headers: {
				"Content-Type": "application/json"
			},
			body: JSON.stringify(employeeData)
		})
			.then(async res => {
				if (!res.ok) {
					const error = await res.json();
					Swal.fire({
						icon: 'error',
						title: 'Registration Failed',
						text: "Validation error: " + JSON.stringify(error)
					});
					throw new Error("Validation failed");
				}
				return res.json();
			})
			.then(data => {

				Swal.fire({
					icon: 'success',
					title: 'Success!',
					text: 'Employee added successfully!'
				});
				console.log('Server Response:', data);
				form.reset();
				showSection('login-section', 'nav-login');
			})
			.catch(err => {
				console.error('Registration Fetch Error:', err);

			});
	});


	//Login form
	document.getElementById('login-form').addEventListener('submit', function(e) {
		e.preventDefault();
		const form = this;
		const loginData = {
			email: form.elements['login-email'].value,
			password: form.elements['login-password'].value
		};

		console.log('Login Payload:', loginData);

		//  Send Data using FETCH API
		fetch("/employees/login", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(loginData)
		})
			.then(async res => {
				const contentType = res.headers.get("content-type");
				let data;

				if (contentType && contentType.includes("application/json")) {
					data = await res.json();
				} else {
					// Fallback for non-JSON response (e.g., plain text error)
					data = { message: await res.text() };
				}

				if (!res.ok) {
					const errorMessage = data.message || data.error || `Login failed with status: ${res.status}`;
					throw new Error(errorMessage);
				}

				return data;
			})
			.then(data => {
				console.log("Login response data:", data);
				Swal.fire({
					icon: 'success',
					title: 'Login Successful',
					text: 'Redirecting to your dashboard...'
				});
				form.reset();

				const userRole = data.role ? data.role.toUpperCase() : null;
				console.log("User Role detected:", userRole);

				if (data.employeeId) {
					// Use the key 'employeeId' to match the dashboard script
					localStorage.setItem('employeeId', data.employeeId);

				} else {
					console.warn('Login successful but response missing employee ID. Check your backend payload!');
				}

				switch (userRole) {
					case 'ADMIN':
						localStorage.setItem('role', 'ADMIN');
						window.location.href = '/admin-dashboard.html';
						break;
					case 'HR':
						localStorage.setItem('role', 'HR');
						window.location.href = '/hr-dashboard.html';
						break;
					case 'EMPLOYEE':
						localStorage.setItem('role', 'EMPLOYEE');
						window.location.href = '/employee-dashboard.html';
						break;
					default:
						showSection('welcome-section', 'nav-welcome');
						break;
				}

			})
			.catch(err => {
				Swal.fire({
					icon: 'error',
					title: 'Login Error',
					text: `Error occurred during login: ${err.message}`
				});
				console.error("Login error:", err);
			});
	});
});