// admin-dashboard

function initDashboard() {
	const requiredRole = 'ADMIN';
	const storedRole = localStorage.getItem('role');

	//Access restriction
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
	let selectedEnrollmentId = null; // To track the selected enrollment for premium check

	// Base URL for API calls
	const BASE_URL = 'http://localhost:8083';

	// --- API HELPER FUNCTION ---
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



	function switchView(viewId, activeElement) {
	    // Hide all main sections
	    document.querySelectorAll('main section').forEach(section => {
	        section.classList.add('d-none');
	    });

	    // Show the target section
	    document.getElementById(viewId)?.classList.remove('d-none');

	    //  Remove active class from ALL potential navigators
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

		const hasEmployeeActions = tableBodyId === 'employee-data-body';
		// Colspan calculation for tables
		const colspan = columnOrder.length + (clickable ? 1 : 0) + (hasEmployeeActions ? 1 : 0);

		if (!dataArray || dataArray.length === 0) {
			tbody.innerHTML = `<tr><td colspan="${colspan}" class="text-center text-muted">No data found.</td></tr>`;
			return;
		}

		dataArray.forEach(item => {
			const row = tbody.insertRow();

			// Enrollment Click Listener for Premium Check
			if (tableBodyId === 'enrollment-data-body') {
				row.style.cursor = 'pointer';
				row.dataset.enrollmentId = item.enrollmentId;
				row.addEventListener('click', (e) => {
					document.querySelectorAll('#enrollment-data-body tr').forEach(r => r.classList.remove('table-primary'));
					e.currentTarget.classList.add('table-primary');
					selectedEnrollmentId = e.currentTarget.dataset.enrollmentId;
					document.getElementById('premium-check-output').innerHTML =
						`<p class="text-info text-center">Enrollment ID ${selectedEnrollmentId} selected. Click 'Check Premium' button.</p>`;
				});
			}

			// Data Cell rendering
			columnOrder.forEach(key => {
				let value;

				// Handle nested data
				if (tableBodyId === 'all-claims-admin-body') {
					if (key === 'enrollmentId') {
						value = item.enrollment?.enrollmentId || 'N/A';
					} else if (key === 'policyId') {
						value = item.enrollment?.policy?.policyId || 'N/A';
					} else {
						value = item[key] || 'N/A';
					}
				} else if (tableBodyId === 'enrollment-data-body') {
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

				// Formatting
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

			//  EMPLOYEE ACTIONS COLUMN (Edit, Delete)
			if (hasEmployeeActions) {
				const actionCell = row.insertCell();
				actionCell.classList.add('action-column');

				const employeeId = item.employeeId;
				const employeeName = item.name;

				// Edit Button
				const editBtn = document.createElement('button');
				editBtn.innerHTML = '<i class="fa fa-edit"></i>';
				editBtn.classList.add('btn', 'btn-sm', 'btn-warning', 'me-1');
				editBtn.title = 'Edit Employee';
				editBtn.onclick = () => openEditModal(employeeId);

				// Delete Button
				const deleteBtn = document.createElement('button');
				deleteBtn.innerHTML = '<i class="fa fa-trash-alt"></i>';
				deleteBtn.classList.add('btn', 'btn-sm', 'btn-danger', 'me-1');
				deleteBtn.title = 'Delete Employee';
				deleteBtn.onclick = () => openDeleteModal(employeeId, employeeName);



				actionCell.appendChild(editBtn);
				actionCell.appendChild(deleteBtn);

			}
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

	//MODAL HANDLERS 

	
	// Populates the edit modal with employee data and shows it. 
	function openEditModal(employeeId) {
		const employee = currentEmployeeTableData.find(e => e.employeeId == employeeId);

		if (!employee) {
			Swal.fire({
                icon: 'error',
                title: 'Data Not Found',
                text: 'Employee data not found locally. Please search again.'
            });
			return;
		}

		// Populate modal fields
		document.getElementById('edit-employee-id').value = employee.employeeId;
		document.getElementById('edit-employee-name').value = employee.name;
		document.getElementById('edit-employee-email').value = employee.email;

		if (employee.dob) {
			document.getElementById('edit-employee-dob').value = employee.dob.split('T')[0];
		} else {
			document.getElementById('edit-employee-dob').value = '';
		}

		document.getElementById('edit-employee-org-id').value = employee.organization?.organizationId || '';

		document.getElementById('edit-employee-phone').value = employee.phone || '';
		document.getElementById('edit-employee-address').value = employee.address || '';
		document.getElementById('edit-employee-designation').value = employee.designation || '';

		// Show the modal
		const editModal = new bootstrap.Modal(document.getElementById('editEmployeeModal'));
		editModal.show();
	}

	// Populates the delete modal with employee data and shows it. 
	function openDeleteModal(employeeId, employeeName) {
		document.getElementById('delete-employee-id-text').textContent = employeeId;
		document.getElementById('delete-employee-name-text').textContent = employeeName;
		document.getElementById('confirm-delete-employee-btn').dataset.employeeId = employeeId;

		const deleteModal = new bootstrap.Modal(document.getElementById('deleteEmployeeModal'));
		deleteModal.show();
	}

    //update employee details
	async function updateEmployeeDetails(empId, updateData) {

		// Check if the organization ID is a valid number string
		const orgIdInput = updateData.orgId ? String(updateData.orgId).trim() : '';
		const isOrgIdValid = orgIdInput && !isNaN(parseInt(orgIdInput));

		const body = {
			employeeId: parseInt(empId),
			name: updateData.name,
			email: updateData.email,
			phone: updateData.phone,
			address: updateData.address,
			designation: updateData.designation,
			dob: updateData.dob,

			organization: isOrgIdValid
				? { organizationId: parseInt(orgIdInput) }
				: null
		};

		await apiFetch(`employees/update/${empId}`, 'PUT', body);

		return { success: true, message: "Details updated successfully." };
	}

	// EMPLOYEE CRUD ACTIONS 


	// Listener for Save changes in Edit Employee Modal (UPDATE)
	document.getElementById('edit-employee-form')?.addEventListener('submit', async (e) => {
		e.preventDefault();

		const empId = document.getElementById('edit-employee-id').value.trim();
		if (!empId) return;

		//  Gather all data from form fields
		const updateData = {
			name: document.getElementById('edit-employee-name').value,
			email: document.getElementById('edit-employee-email').value,
			phone: document.getElementById('edit-employee-phone').value,
			address: document.getElementById('edit-employee-address').value,
			designation: document.getElementById('edit-employee-designation').value,
			dob: document.getElementById('edit-employee-dob').value,
			// orgId: Pass the raw string value from the input
			orgId: document.getElementById('edit-employee-org-id').value,
		};

		try {
			//  Call the new helper function
			await updateEmployeeDetails(empId, updateData);

            Swal.fire({
                icon: 'success',
                title: 'Updated!',
                text: `Employee ${empId} updated successfully!`
            });

			bootstrap.Modal.getInstance(document.getElementById('editEmployeeModal')).hide();
			document.getElementById('get-all-employees-btn').click();

		} catch (error) {
            Swal.fire({
                icon: 'error',
                title: 'Update Failed',
                text: `Failed to update employee: ${error.message}`
            });
		}
	});


	// Listener for Confirm Delete Button (DELETE)
	document.getElementById('confirm-delete-employee-btn')?.addEventListener('click', async (e) => {
		const empId = e.currentTarget.dataset.employeeId;
		if (!empId) return;

		try {
			await apiFetch(`employees/delete/${empId}`, 'DELETE');
			
            Swal.fire({
                icon: 'success',
                title: 'Deleted!',
                text: `Employee ${empId} successfully deleted!`
            });

			bootstrap.Modal.getInstance(document.getElementById('deleteEmployeeModal')).hide();
			document.getElementById('get-all-employees-btn').click();

		} catch (error) {
            Swal.fire({
                icon: 'error',
                title: 'Deletion Failed',
                text: `Failed to delete employee: ${error.message}`
            });
		}
	});

	// DATA ACCESS EVENT HANDLERS (Dashboard View)

	//display all employees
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

	//display employees by id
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

	//display all enrollments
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

	//dispay enrollments by id
	document.getElementById('get-enrollment-by-id-btn')?.addEventListener('click', async () => {
		const id = document.getElementById('enrollment-id-search').value.trim();
		if (!id) return;

		try {
			const data = await apiFetch(`/enrollments/employee/${id}`);

			currentEnrollmentTableData = Array.isArray(data) ? data : (data ? [data] : []);
			selectedEnrollmentId = null;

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

	//premium calculation button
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

			let premium;

			if (typeof result === 'number') {
				premium = result;
			} 
			if (premium === undefined || premium === null) {
				const errorMessage = result.message || "API response did not contain the premium amount.";
				throw new Error(errorMessage);
			}

			premium = parseFloat(premium);


			const formattedPremium = premium.toFixed(2);
			output.textContent = `Premium for Enrollment ${id}: $${formattedPremium}`;

		} catch (e) {
			console.error("Premium check failed:", e);
			output.textContent = `Error calculating premium for Enrollment ${id}: ${e.message.split(':')[0].trim()}`;
		}
	});

	// POLICY MANAGEMENT EVENT HANDLERS (Policy View)
		 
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

	document.getElementById('policy-form')?.addEventListener('submit', async (e) => {
	    e.preventDefault();
	    const policyData = {
	        policyName: document.getElementById('policy-name').value,
	        policyType: document.getElementById('policy-type').value,
	        coverageAmount: parseFloat(document.getElementById('coverage-amount').value),
	        premiumAmount: parseFloat(document.getElementById('premium-amount').value),
	    };

	    try {
	        const result = await apiFetch('policy/create', 'POST', policyData);
	        Swal.fire({
	            icon: 'success',
	            title: 'Policy Created',
	            text: `Policy ${result.policyId} created successfully!`
	        });
	        document.getElementById('policy-form').reset();
	        document.getElementById('get-all-policies-btn').click();
	    } catch (error) {
	        Swal.fire({
	            icon: 'error',
	            title: 'Creation Failed',
	            text: `Failed to create policy: ${error.message}`
	        });
	    }
	});

	document.getElementById('update-policy-btn')?.addEventListener('click', async () => {
	    const policyId = document.getElementById('policy-id').value.trim();
	    if (!policyId) {
	        Swal.fire({
	            icon: 'warning',
	            title: 'Missing ID',
	            text: "Please enter a Policy ID to update."
	        });
	        return;
	    }

	    const policyData = {
	        policyId: policyId,
	        policyName: document.getElementById('policy-name').value,
	        policyType: document.getElementById('policy-type').value,
	        coverageAmount: parseFloat(document.getElementById('coverage-amount').value),
	        premiumAmount: parseFloat(document.getElementById('premium-amount').value),
	    };

	    try {
	        await apiFetch(`policy/update/${policyId}`, 'PUT', policyData);
	        Swal.fire({
	            icon: 'success',
	            title: 'Policy Updated',
	            text: `Policy ${policyId} updated successfully!`
	        });
	        document.getElementById('get-all-policies-btn').click();
	    } catch (error) {
	        Swal.fire({
	            icon: 'error',
	            title: 'Update Failed',
	            text: `Failed to update policy as policy id is invaldid`
	        });
	    }
	});

	document.getElementById('delete-policy-btn')?.addEventListener('click', async () => {
	    const policyId = document.getElementById('policy-delete-id').value.trim();
	    if (!policyId) {
	        Swal.fire({
	            icon: 'warning',
	            title: 'Missing ID',
	            text: "Please enter a Policy ID to delete."
	        });
	        return;
	    }
	    
	    const result = await Swal.fire({
	        title: 'Are you sure?',
	        text: `You are about to DELETE Policy ID: ${policyId}. This is irreversible.`,
	        icon: 'warning',
	        showCancelButton: true,
	        confirmButtonColor: '#d33',
	        confirmButtonText: 'Yes, delete it!',
	        cancelButtonText: 'No, cancel'
	    });

	    if (!result.isConfirmed) return;

	    try {
	        await apiFetch(`policy/delete/${policyId}`, 'DELETE');
	        Swal.fire({
	            icon: 'success',
	            title: 'Policy Deleted',
	            text: `Policy ${policyId} deleted successfully!`
	        });
	        document.getElementById('get-all-policies-btn').click();
	        document.getElementById('policy-delete-id').value = '';
	    } catch (error) {
	        Swal.fire({
	            icon: 'error',
	            title: 'Deletion Failed',
	            text: `Failed to delete policy as no such policy exits`
	        });
	    }
	});


	// ORGANIZATION MANAGEMENT EVENT HANDLERS (Organization View) 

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

	document.getElementById('organization-form')?.addEventListener('submit', async (e) => {
	    e.preventDefault();
	    const orgId = document.getElementById('org-id').value.trim();
	    const orgData = {
	        organizationName: document.getElementById('org-name').value,
	        contactPerson: document.getElementById('contact-person').value,
	        contactEmail: document.getElementById('contact-email').value,
	    };

	    const method = orgId ? 'PUT' : 'POST';
	    const endpoint = orgId ? `organizations/update/${orgId}` : 'organizations/add';

	    if (orgId) {
	        orgData.organizationId = orgId;
	    }

	    try {
	        await apiFetch(endpoint, method, orgData);
	        // 🔄 Replaced alert with Swal.fire (Success)
	        Swal.fire({
	            icon: 'success',
	            title: 'Success',
	            text: `Organization ${orgId ? 'updated' : 'created'} successfully!`
	        });
	        document.getElementById('organization-form').reset();
	        document.getElementById('get-all-organizations-btn').click();
	    } catch (error) {
	        // 🔄 Replaced alert with Swal.fire (Error)
	        Swal.fire({
	            icon: 'error',
	            title: 'Save Failed',
	            text: `Failed to save organization as organization id is invalid`
	        });
	    }
	});

	document.getElementById('update-org-btn')?.addEventListener('click', () => {
	    document.getElementById('organization-form').dispatchEvent(new Event('submit'));
	});

	document.getElementById('delete-org-btn')?.addEventListener('click', async () => {
	    const orgId = document.getElementById('org-delete-id').value.trim();
	    if (!orgId) {
	        Swal.fire({
	            icon: 'warning',
	            title: 'Missing ID',
	            text: "Please enter an Organization ID to delete."
	        });
	        return;
	    }
	    
	    const result = await Swal.fire({
	        title: 'Are you sure?',
	        text: `You are about to DELETE Organization ID: ${orgId}.`,
	        icon: 'warning',
	        showCancelButton: true,
	        confirmButtonColor: '#d33',
	        confirmButtonText: 'Yes, delete it!',
	        cancelButtonText: 'No, cancel'
	    });

	    if (!result.isConfirmed) return;

	    try {
	        await apiFetch(`organizations/delete/${orgId}`, 'DELETE');
	        Swal.fire({
	            icon: 'success',
	            title: 'Organization Deleted',
	            text: `Organization ${orgId} deleted successfully!`
	        });
	        document.getElementById('get-all-organizations-btn').click();
	        document.getElementById('org-delete-id').value = '';
	    } catch (error) {
	        Swal.fire({
	            icon: 'error',
	            title: 'Deletion Failed',
	            text: `Failed to delete organization as no such organziation exits`
	        });
	    }
	});
	 

	// CLAIMS MANAGEMENT EVENT HANDLERS (Claims View) 

	document.getElementById('admin-list-all-claims-btn')?.addEventListener('click', async () => {
	    try {
	        const rawClaims = await apiFetch('claims/history');
	        
	        //  Ensure rawClaims is an array (
	        const claimsArray = rawClaims || [];
	        
	        // Map over the array to process each claim and add the employeeName property
	        currentClaimsTableData = claimsArray.map(claim => {
				
	            const policyId = claim.enrollment?.policy?.policyId || claim.enrollmentEntity?.policy?.policyId || 'N/A';
	            const employeeName = claim.enrollment?.employee?.name || claim.enrollmentEntity?.employee?.name || 'N/A';

	            return {
	                ...claim, 
	                policyId: policyId, 
	                employeeName: employeeName 
	            };
	        });

	        // The renderTable function now receives the processed array
	        renderTable(currentClaimsTableData, 'all-claims-admin-body', ['claimId', 'employeeName', 'enrollmentId', 'policyId', 'claimReason', 'claimAmount', 'claimDate', 'claimStatus']);

	    } catch (e) {
	        console.error("Error fetching all claims:", e);
	        renderTable([], 'all-claims-admin-body', ['claimId', 'employeeName', 'enrollmentId', 'policyId', 'claimReason', 'claimAmount', 'claimDate', 'claimStatus']);
	    }
	});

	document.getElementById('admin-get-claim-details-btn')?.addEventListener('click', async () => {
		const claimId = document.getElementById('admin-claim-id-search').value.trim();
		const output = document.getElementById('admin-claim-details-output');
		output.innerHTML = '<p class="text-center text-muted">Searching...</p>';

		if (!claimId) {
			output.innerHTML = '<p class="text-danger text-center">Please enter a Claim ID.</p>';
			return;
		}

		try {
			const claim = await apiFetch(`claims/get/${claimId}`);

			if (claim && claim.claimId) {

				const enrollmentId = claim.enrollment?.enrollmentId || 'N/A';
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
			output.innerHTML = `<p class="text-danger text-center">Claim not found.</p>`;
		}
	});

	document.getElementById('admin-update-claim-status-btn')?.addEventListener('click', async () => {
		const claimId = document.getElementById('admin-claim-id-search').value.trim();
		const newStatus = document.getElementById('admin-claim-new-status').value;

		if (!claimId) {
			Swal.fire({
                icon: 'warning',
                title: 'Missing ID',
                text: "Please search for a Claim ID first."
            });
			return;
		}
		
		const result = await Swal.fire({
			title: 'Confirm Status Update',
			text: `Confirm status update for Claim ${claimId} to ${newStatus}?`,
			icon: 'question',
			showCancelButton: true,
			confirmButtonText: 'Yes, update',
			cancelButtonText: 'Cancel'
		});

		if (!result.isConfirmed) return;

		try {
			const endpoint = `claims/update/${claimId}?status=${newStatus}`;

			await apiFetch(endpoint, 'PUT');

			Swal.fire({
                icon: 'success',
                title: 'Status Updated',
                text: `Claim ${claimId} status updated to ${newStatus}.`
            });
			document.getElementById('admin-get-claim-details-btn').click();
			document.getElementById('admin-list-all-claims-btn').click();
		} catch (error) {
			Swal.fire({
                icon: 'error',
                title: 'Update Failed',
                text: `Failed to update claim status: ${error.message}`
            });
		}
	});


	//Report generation
	async function downloadReport(reportType, format) {
		const outputArea = document.getElementById('report-output-area');
		outputArea.innerHTML = `<div class="text-center text-primary"><i class="fa fa-spinner fa-spin me-2"></i> Generating ${reportType.toUpperCase()} ${format} report...</div>`;

		try {
			const endpoint = `report/export?reportType=${reportType}&format=${format}`;
			const response = await apiFetch(endpoint, 'GET', null, true);

			// Extract Filename from Headers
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

	// REPORT GENERATION EVENT HANDLERS (Reports View) 

	// Employee Report Buttons Handler
	document.getElementById('generate-employee-report-btn')?.addEventListener('click', () => {
		document.getElementById('export-csv-btn').onclick = () => downloadReport('employee', 'xlsx');
		document.getElementById('export-pdf-btn').onclick = () => downloadReport('employee', 'pdf');

		document.getElementById('report-output-area').innerHTML = '<p class="text-info text-center">Select Export CSV or Export PDF to download the Employee Report.</p>';
		document.getElementById('export-csv-btn').disabled = false;
		document.getElementById('export-pdf-btn').disabled = false;
		document.getElementById('report-table').classList.add('d-none');
	});

	// Policy Report Buttons Handler
	document.getElementById('generate-policy-report-btn')?.addEventListener('click', () => {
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
			const response = await fetch('/employees/logout', {
				method: 'GET'
			});

			if (response.ok) {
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