// hr-dashboard

function initDashboard() {
	const requiredRole = 'HR';
	const storedRole = localStorage.getItem('role');

	//access restriction
	if (storedRole !== requiredRole) {
		console.error(`Access Denied. User role (${storedRole}) is not ${requiredRole}.`);
		Swal.fire({
            icon: 'error',
            title: 'Access Denied',
            text: 'Access Restricted. Redirecting to home page.',
            timer: 3000,
            timerProgressBar: true
        }).then(() => {
            window.location.href = '/index.html';
        });
		return;
	}
}

document.addEventListener('DOMContentLoaded', initDashboard);
document.addEventListener('DOMContentLoaded', () => {

	const employeeId = localStorage.getItem('employeeId');

	if (!employeeId) {
		console.error('Authentication Error: Employee ID not found in localStorage. Please log in.');
		Swal.fire({
            icon: 'error',
            title: 'Authentication Error',
            text: 'Employee ID not found. Redirecting to login.',
            timer: 3000,
            timerProgressBar: true
        }).then(() => {
            window.location.href = 'index.html';
        });
		return;
	}

	// GLOBAL STATE 
	let currentEmployeeTableData = [];
	let currentEnrollmentTableData = [];
	let currentPoliciesTableData = [];
	let currentOrganizationsTableData = [];
	let currentClaimsTableData = [];
	let selectedEnrollmentId = null;

	// Base URL for API calls
	const BASE_URL = 'http://localhost:8083';

	// API HELPER FUNCTION 
	async function apiFetch(endpoint, method = 'GET', body = null, isDownload = false) {
		const url = `${BASE_URL}${endpoint.startsWith('/') ? endpoint : '/' + endpoint}`;
		const options = {
			method: method,
			headers: {
				...(!isDownload && { 'Content-Type': 'application/json' }),
			},
		};

		if (body) {
			options.body = JSON.stringify(body);
		}

		try {
			const response = await fetch(url, options);

			if (isDownload && response.ok) {
				return response;
			}

			if (!response.ok) {
				const errorText = await response.text();
				try {
					const errorData = JSON.parse(errorText);
					throw new Error(errorData.message || `API Error: ${response.status}`);
				} catch (e) {
					console.error(`Raw Error Response from Server (${response.status}):`, errorText);
					throw new Error(`API Error (${response.status}): ${errorText.substring(0, 80)}...`);
				}
			}

			if (response.status === 204) {
				return { success: true, message: "Action successful. No content returned." };
			}

			const contentType = response.headers.get('content-type');
			if (response.status >= 200 && response.status < 300 && (!contentType || !contentType.includes('application/json'))) {
				const textResponse = await response.text();
				return { success: true, message: textResponse || "Action successful." };
			}

			return await response.json();

		} catch (error) {
			if (error instanceof SyntaxError) {
				console.error(`JSON Parsing Failed for URL: ${url}. The server returned malformed JSON.`);
			}
			throw error;
		}
	}


	//  UI HELPERS 

	function switchView(viewId, activeElement) {
		    //  Hide all main sections
		    document.querySelectorAll('main section').forEach(section => {
		        section.classList.add('d-none');
		    });

		    //  Show the target section
		    document.getElementById(viewId)?.classList.remove('d-none');

		    // 3Remove active class from ALL potential navigators
		    document.querySelectorAll('.nav-link').forEach(link => {
		        link.classList.remove('active');
		    });

		    // Add active class to the element that was just clicked
		    if (activeElement) {
		        activeElement.classList.add('active');
		    }
		}
	// Renders the contents of an array into a table body. 
	function renderTable(dataArray, tableBodyId, columnOrder, clickable = false) {
		const tbody = document.getElementById(tableBodyId);
		if (!tbody) return;

		tbody.innerHTML = '';

		if (!dataArray || dataArray.length === 0) {
			const colspan = columnOrder.length + (clickable ? 1 : 0);
			tbody.innerHTML = `<tr><td colspan="${colspan}" class="text-center text-muted">No data found.</td></tr>`;
			return;
		}

		dataArray.forEach(item => {
			const row = tbody.insertRow();

			// Add Click Listener for Enrollment Selection (Dashboard)
			if (tableBodyId === 'enrollment-data-body') {
				row.style.cursor = 'pointer';
				row.dataset.enrollmentId = item.enrollmentId;
				row.addEventListener('click', (e) => {
					// Clear previous selection highlight
					document.querySelectorAll('#enrollment-data-body tr').forEach(r => r.classList.remove('table-primary'));

					// Highlight the clicked row
					e.currentTarget.classList.add('table-primary');

					// Set the global state for premium calculation
					selectedEnrollmentId = e.currentTarget.dataset.enrollmentId;
					document.getElementById('premium-check-output').innerHTML =
						`<p class="text-success fw-bold">Enrollment ID ${selectedEnrollmentId} selected. Click 'Check Premium' button.</p>`;
				});
			}

			columnOrder.forEach(key => {
				let value;
				let targetBody = tableBodyId; 

				// Handle nested data for Claims table 
				if (targetBody === 'all-claims-hr-body') {
					if (key === 'enrollmentId') {
						value = item.enrollment?.enrollmentId || item.enrollmentEntity?.enrollmentId || 'N/A';
					} else if (key === 'policyId') {
						value = item.enrollment?.policy?.policyId || item.enrollmentEntity?.policy?.policyId || 'N/A';
					} else {
						value = item[key] || 'N/A';
					}
					// Handle nested data for Enrollment table
				} else if (targetBody === 'enrollment-data-body') {
					if (key === 'employeeId') {
						value = item.employee?.employeeId || item.employeeId || 'N/A';
					} else if (key === 'policyId') {
						value = item.policy?.policyId || item.policyId || 'N/A';
					} else {
						value = item[key] || 'N/A';
					}
				} else {
					value = item[key] || 'N/A';
				}

				if (key.toLowerCase().includes('amount') || key.toLowerCase().includes('premium')) {
					value = `$${parseFloat(value).toFixed(2)}`;
				} else if (key.toLowerCase().includes('status')) {
					const statusSpan = document.createElement('span');
					statusSpan.textContent = String(value).toUpperCase();
					statusSpan.className = getStatusClass(value);
					row.insertCell().appendChild(statusSpan);
					return;

				}

				row.insertCell().textContent = value;
			});
		});
	}

	function getStatusClass(status) {
		status = (status || '').toUpperCase();
		switch (status) {
			case 'APPROVED':
				return 'badge bg-success';
			case 'REJECTED':
				return 'badge bg-danger';
			case 'SUBMITTED':
				return 'badge bg-warning text-dark';
			case 'ACTIVE': // For Enrollment Status
				return 'badge bg-primary';
			case 'CANCELLED': // For Enrollment Status
				return 'badge bg-secondary';
			default:
				return 'badge bg-secondary';
		}
	}


	// DATA ACCESS EVENT HANDLERS (Dashboard View)

	// Employee Data Access
	document.getElementById('get-all-employees-btn')?.addEventListener('click', async () => {
		try {
			const data = await apiFetch('employees/getAll');

			currentEmployeeTableData = data || [];

			renderTable(currentEmployeeTableData, 'employee-data-body', ['employeeId', 'name', 'email', 'phone', 'address', 'designation']);
		} catch (e) {
			console.error("Error fetching all employees:", e);
			renderTable([], 'employee-data-body', ['employeeId', 'name', 'email', 'phone', 'address', 'designation']);
		}
	});

	document.getElementById('get-employee-by-id-btn')?.addEventListener('click', async () => {
		const id = document.getElementById('employee-id-search').value.trim();
		if (!id) return;

		try {
			const data = await apiFetch(`employees/get/${id}`);
			currentEmployeeTableData = data ? [data] : [];
			renderTable(currentEmployeeTableData, 'employee-data-body', ['employeeId', 'name', 'email', 'phone', 'address', 'designation']);
		} catch (e) {
			console.error("Error fetching employee by ID:", e);
			renderTable([], 'employee-data-body', ['employeeId', 'name', 'email', 'phone', 'address', 'designation']);
		}
	});

	// Enrollment Data Access
	document.getElementById('get-all-enrollments-btn')?.addEventListener('click', async () => {
		try {
			const data = await apiFetch('enrollments/getAll');
			currentEnrollmentTableData = data || [];
			renderTable(currentEnrollmentTableData, 'enrollment-data-body', ['enrollmentId', 'employeeId', 'policyId', 'status']);
		} catch (e) {
			console.error("Error fetching all enrollments:", e);
			renderTable([], 'enrollment-data-body', ['enrollmentId', 'employeeId', 'policyId', 'status']);
		}
	});

	// Enrollment Search by Employee ID 
	document.getElementById('get-enrollment-by-id-btn')?.addEventListener('click', async () => {
		const id = document.getElementById('enrollment-id-search').value.trim();
		if (!id) return;

		try {
			const data = await apiFetch(`/enrollments/employee/${id}`);

			currentEnrollmentTableData = Array.isArray(data) ? data : (data ? [data] : []);
			selectedEnrollmentId = null; // Reset selection on new search

			const output = document.getElementById('premium-check-output');

			if (currentEnrollmentTableData.length > 0) {
				renderTable(currentEnrollmentTableData, 'enrollment-data-body', ['enrollmentId', 'employeeId', 'policyId', 'status']);
				output.innerHTML = `<p class="text-info text-center">Found ${currentEnrollmentTableData.length} enrollment(s). Click on a row in the table to select an enrollment for premium check.</p>`;
			} else {
				output.innerHTML = '<p class="text-danger text-center">No enrollments found for this Employee ID.</p>';
				renderTable([], 'enrollment-data-body', ['enrollmentId', 'employeeId', 'policyId', 'status']);
			}
		} catch (e) {
			console.error("Error fetching enrollment by Employee ID:", e);
			document.getElementById('premium-check-output').innerHTML = `<p class="text-danger text-center">Error fetching enrollments: ${e.message.split(':')[0].trim()}</p>`;
			renderTable([], 'enrollment-data-body', ['enrollmentId', 'employeeId', 'policyId', 'status']);
		}
	});

	// Premium Check Button
	document.getElementById('check-premium-btn')?.addEventListener('click', async () => {
		const id = selectedEnrollmentId; 
		const output = document.getElementById('premium-check-output');
		output.textContent = '';

		if (!id) {
			output.textContent = 'Please search for an Employee ID and then click on a row in the table to select an Enrollment ID.';
			return;
		}

		output.innerHTML = '<div class="spinner-border spinner-border-sm me-2" role="status"></div> Calculating premium for Enrollment ID ' + id + '...';

		try {
			const result = await apiFetch(`/premium/calculate/${id}`, 'GET');

			//  check for direct number/string or nested properties
			let premium;
			if (typeof result === 'number') {
				premium = result;
			}

			if (premium === undefined || premium === null) {
				const errorMessage = result.message || "API response did not contain the premium amount.";
				throw new Error(errorMessage);
			}

			premium = parseFloat(premium);


			// Display the successfully calculated premium (formatted)
			const formattedPremium = premium.toFixed(2);
			output.textContent = `Premium for Enrollment ${id}: $${formattedPremium}`;

		} catch (e) {
			console.error("Premium check failed:", e);
			output.textContent = `Error calculating premium for Enrollment ${id}: ${e.message.split(':')[0].trim()}`;
		}
	});


	// POLICY VIEW (View Only) 

	document.getElementById('get-all-policies-btn')?.addEventListener('click', async () => {
		try {
			const data = await apiFetch('policy/getAll');
			currentPoliciesTableData = data || [];
			renderTable(currentPoliciesTableData, 'all-policies-body', ['policyId', 'policyName', 'policyType', 'coverageAmount', 'premiumAmount']);
		} catch (e) {
			console.error("Error fetching all policies:", e);
			renderTable([], 'all-policies-body', ['policyId', 'policyName', 'policyType', 'coverageAmount', 'premiumAmount']);
		}
	});


	// ORGANIZATION VIEW (View Only) 

	document.getElementById('get-all-organizations-btn')?.addEventListener('click', async () => {
		try {
			const data = await apiFetch('organizations/getAll');
			currentOrganizationsTableData = data || [];
			renderTable(currentOrganizationsTableData, 'all-organizations-body', ['organizationId', 'organizationName', 'contactPerson', 'contactEmail']);
		} catch (e) {
			console.error("Error fetching all organizations:", e);
			renderTable([], 'all-organizations-body', ['organizationId', 'organizationName', 'contactPerson', 'contactEmail']);
		}
	});


	// CLAIMS MANAGEMENT EVENT HANDLERS (Claims View) 

	document.getElementById('hr-list-all-claims-btn')?.addEventListener('click', async () => {
	    try {
	        const rawClaims = await apiFetch('claims/history');
	        
	        //  Ensure rawClaims is an array (or default to empty array)
	        const claimsArray = rawClaims || [];
	        
	        //  Map over the array to process each claim and extract nested properties
	        currentClaimsTableData = claimsArray.map(claim => {
	            const enrollmentId = claim.enrollment?.enrollmentId || 'N/A';
	            const policyId = claim.enrollment?.policy?.policyId || claim.enrollmentEntity?.policy?.policyId || 'N/A';
	            
	            const employeeName = claim.enrollment?.employee?.name || claim.enrollmentEntity?.employee?.name || 'N/A';

	            return {
	                ...claim, 
	                enrollmentId: enrollmentId, 
	                policyId: policyId,         
	                employeeName: employeeName  
	            };
	        });

	        // The renderTable function now receives the processed array with flat properties
	        renderTable(currentClaimsTableData, 'all-claims-hr-body', ['claimId', 'employeeName', 'enrollmentId', 'policyId', 'claimReason', 'claimAmount', 'claimDate', 'claimStatus']);

	    } catch (e) {
	        console.error("Error fetching all claims:", e);
	        renderTable([], 'all-claims-hr-body', ['claimId', 'employeeName', 'enrollmentId', 'policyId', 'claimReason', 'claimAmount', 'claimDate', 'claimStatus']);
	    }
	});

	// Get Claim Details by ID 
	document.getElementById('hr-get-claim-details-btn')?.addEventListener('click', async () => {
		const claimId = document.getElementById('hr-claim-id-search').value.trim();
		const output = document.getElementById('hr-claim-details-output');
		output.innerHTML = '<p class="text-center text-muted">Searching...</p>';

		if (!claimId) {
			output.innerHTML = '<p class="text-danger text-center">Please enter a Claim ID.</p>';
			return;
		}

		try {
			const claim = await apiFetch(`claims/get/${claimId}`);

			if (claim && claim.claimId) {
				const enrollmentId = claim.enrollment?.enrollmentId || claim.enrollmentEntity?.enrollmentId || 'N/A';
				const policyId = claim.enrollment?.policy?.policyId || claim.enrollmentEntity?.policy?.policyId || 'N/A';
				const employeeName = claim.enrollment?.employee?.name || claim.enrollmentEntity?.employee?.name || 'N/A';

				output.innerHTML = `
                <p><strong>Claim ID:</strong> ${claim.claimId}</p>
				<p><strong>Employee Name:</strong> ${employeeName}</p>
                <p><strong>Enrollment ID:</strong> ${enrollmentId}</p>
                <p><strong>Policy ID:</strong> ${policyId}</p>
                <p><strong>Amount:</strong> $${parseFloat(claim.claimAmount).toFixed(2)}</p>
                <p><strong>Date:</strong> ${new Date(claim.claimDate).toLocaleDateString()}</p>
                <p><strong>Description:</strong> ${claim.claimReason || 'N/A'}</p>
                <p><strong>Status:</strong> <span class="${getStatusClass(claim.claimStatus)}">${claim.claimStatus}</span></p>
            `;
			} else {
				output.innerHTML = '<p class="text-danger text-center">Claim not found.</p>';
			}
		} catch (e) {
			console.error("Error fetching claim by ID:", e);
			output.innerHTML = `<p class="text-danger text-center">Claim not found.</p>`;
		}
	});

	//Report generation
	async function downloadReport(reportType, format) {
		const outputArea = document.getElementById('report-output-area');
		outputArea.innerHTML = `<div class="text-center text-primary"><i class="fa fa-spinner fa-spin me-2"></i> Generating ${reportType.toUpperCase()} ${format} report...</div>`;

		try {
			const endpoint = `report/export?reportType=${reportType}&format=${format}`;
			const response = await apiFetch(endpoint, 'GET', null, true);

			//  Extract Filename from Headers
			const contentDisposition = response.headers.get('Content-Disposition');
			let filename = `${reportType}_report.${format}`;
			if (contentDisposition) {
				const match = contentDisposition.match(/filename="?(.+)"?/);
				if (match && match[1]) {
					filename = match[1];
				}
			}

			//  Create and Trigger Download
			const blob = await response.blob();
			const url = window.URL.createObjectURL(blob);
			const a = document.createElement('a');
			a.href = url;
			a.download = filename;
			document.body.appendChild(a);
			a.click();
			document.body.removeChild(a);
			window.URL.revokeObjectURL(url);

			//  Update UI
			outputArea.innerHTML = `<p class="text-success text-center">✅ ${reportType.toUpperCase()} report successfully downloaded as ${filename}.</p>`;

		} catch (e) {
			outputArea.innerHTML = `<p class="text-danger text-center">❌ Error generating report: ${e.message}</p>`;
		} finally {
			// Reset buttons and hide table view after generation attempt
			document.getElementById('report-table').classList.add('d-none');
			document.getElementById('export-csv-btn').disabled = true;
			document.getElementById('export-pdf-btn').disabled = true;
		}
	}

	//  REPORT GENERATION EVENT HANDLERS (Reports View) 

	// Employee Report Buttons Handler
	document.getElementById('generate-employee-report-btn')?.addEventListener('click', () => {
		// Set the click handlers for the dynamic export buttons
		document.getElementById('export-csv-btn').onclick = () => downloadReport('employee', 'xlsx');
		document.getElementById('export-pdf-btn').onclick = () => downloadReport('employee', 'pdf');

		document.getElementById('report-output-area').innerHTML = '<p class="text-info text-center">Select Export CSV or Export PDF to download the Employee Report.</p>';
		document.getElementById('export-csv-btn').disabled = false;
		document.getElementById('export-pdf-btn').disabled = false;
		document.getElementById('report-table').classList.add('d-none');
	});

	// Policy Report Buttons Handler
	document.getElementById('generate-policy-report-btn')?.addEventListener('click', () => {
		// Set the click handlers for the dynamic export buttons
		document.getElementById('export-csv-btn').onclick = () => downloadReport('policy', 'xlsx');
		document.getElementById('export-pdf-btn').onclick = () => downloadReport('policy', 'pdf');

		document.getElementById('report-output-area').innerHTML = '<p class="text-info text-center">Select Export CSV or Export PDF to download the Policy Report.</p>';
		document.getElementById('export-csv-btn').disabled = false;
		document.getElementById('export-pdf-btn').disabled = false;
		document.getElementById('report-table').classList.add('d-none');
	});

	// NAVIGATION & INITIALIZATION

	document.getElementById('nav-dashboard')?.addEventListener('click', () => switchView('dashboard-view'));
	document.getElementById('nav-home-link')?.addEventListener('click', () => switchView('dashboard-view'));
	document.getElementById('nav-policies-link')?.addEventListener('click', () => switchView('policy-view'));
	document.getElementById('nav-organizations-link')?.addEventListener('click', () => switchView('organization-view'));
	document.getElementById('nav-claims-link')?.addEventListener('click', () => switchView('claims-view'));
	document.getElementById('nav-reports-link')?.addEventListener('click', () => switchView('reports-view'));

	document.getElementById('action-logout')?.addEventListener('click', async () => {

		Swal.fire({
            icon: 'info',
            title: 'Logging Out...',
            text: 'Please wait.',
            allowOutsideClick: false,
            showConfirmButton: false
        });

		try {
			// Send request to the backend logout endpoint
			const response = await fetch('/employees/logout', {
				method: 'GET' // Or POST, based on your backend definition
			});

			// Server returned 200 OK (Session is destroyed)
			if (response.ok) {
				//Clean up client-side storage
				localStorage.removeItem('employeeId');
				localStorage.removeItem('role');
				
                Swal.fire({
                    icon: 'success',
                    title: 'Logout Successful',
                    text: 'You have been logged out.',
                    showConfirmButton: false,
                    timer: 1500
                }).then(() => {
				    window.location.replace('/index.html');
                });


			} else {
				// Handle server-side error during logout (e.g., server down)
				console.error("Logout failed on server. Status:", response.status);
				
                Swal.fire({
                    icon: 'error',
                    title: 'Logout Error',
                    text: 'Error logging out. Please try again.'
                }).then(() => {
				    window.location.href = '/index.html';
                });
			}
		} catch (error) {
			// Handle network error (no connection)
			console.error("Network error during logout:", error);
			
            Swal.fire({
                icon: 'error',
                title: 'Network Error',
                text: 'Network error. Redirecting to home page.'
            }).then(() => {
			    window.location.href = '/index.html';
            });
		}
	});

	// Set initial view on load
	document.addEventListener('DOMContentLoaded', () => {
		switchView('dashboard-view');
	});
});