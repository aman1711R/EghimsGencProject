// employee-dashboard

function initDashboard() {
	const requiredRole = 'EMPLOYEE';
	const storedRole = localStorage.getItem('role');

	//access restriction
	if (storedRole !== requiredRole) {
		console.error(`Access Denied. User role (${storedRole}) is not ${requiredRole}.`);
		Swal.fire({
			icon: 'error',
			title: 'Access Restricted',
			text: 'Your role does not permit access to this page.'
		});
		Swal.fire({
			icon: 'info',
			title: 'Redirecting...',
			text: 'Redirecting to home page.'
		}).then(() => {
			window.location.href = '/index.html';
		});
		return;
	}

}

document.addEventListener('DOMContentLoaded', initDashboard);

document.addEventListener('DOMContentLoaded', () => {
	const employeeId = localStorage.getItem('employeeId');
	const API_BASE_URL = 'http://localhost:8083';

	if (!employeeId) {
		console.error('Authentication Error: Employee ID not found in localStorage. Please log in.');
		Swal.fire({
			icon: 'error',
			title: 'Authentication Error',
			text: 'Employee ID missing. Redirecting to login.'
		}).then(() => {
			window.location.href = 'index.html';
		});
		return;
	}

	// Global state variables
	let currentEmployeeData = null;
	let allPolicyOptions = []; // Renamed to clarify it holds ALL policies




	// API INTERACTION FUNCTIONS (Actual Fetch Calls)
	
	async function apiFetch(endpoint, method = 'GET', body = null) {
		const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : '/' + endpoint}`;
		const options = {
			method: method,
			headers: {
				'Content-Type': 'application/json',
			},
		};

		if (body) {
			options.body = JSON.stringify(body);
		}

		try {
			const response = await fetch(url, options);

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

	//  Fetch Base Employee Details (Unchanged)
	async function fetchEmployeeBaseDetails() {
		const data = await apiFetch(`employees/get/${employeeId}`);
		return {
			id: employeeId,
			name: data.name,
			email: data.email,
			phone: data.phone,
			address: data.address,
			orgId: data.organization ? data.organization.organizationId : null,
			designation: data.designation,
			dob: data.dob,
		};
	}

	// Fetch ALL Enrollment History (Returns List)
	async function fetchEnrollmentHistory() {
		try {
			const history = await apiFetch(`enrollments/employee/${employeeId}`);
			return Array.isArray(history) ? history : [];
		} catch (e) {
			console.error("Failed to fetch enrollment history:", e);
			return [];
		}
	}

	// Filter the history to get ALL ACTIVE enrollments 
	function getActiveEnrollments(enrollmentHistory) {
		if (!enrollmentHistory || enrollmentHistory.length === 0) return [];

		return enrollmentHistory.filter(e => e.status === 'ACTIVE');
	}

	// Fetch Full Policy Details by ID 
	async function fetchPolicyDetails(policyId) {
		return await apiFetch(`policy/get/${policyId}`);
	}


	// Fetch ALL Policy Options 
	async function fetchPolicyOptions() {
		return await apiFetch(`policy/getAll`);
	}

	//Function to Fetch and Populate Organizations

	async function fetchAndPopulateOrganizations() {
	    const orgSelect = document.getElementById('update-org-id');

	    orgSelect.innerHTML = '<option value="" selected disabled>-- Loading Organizations... --</option>';
	    
	    try {
	        const organizations = await apiFetch('/organizations/getAll', 'GET'); 

	        orgSelect.innerHTML = '<option value="" selected disabled>-- Select Organization --</option>';

	        if (Array.isArray(organizations) && organizations.length > 0) {
	            organizations.forEach(org => {
	                const option = document.createElement('option');
	                option.value = org.organizationId; 
	                option.textContent = org.organizationName || org.organizationId; 
	                orgSelect.appendChild(option);
	            });
	        } else {
	            orgSelect.innerHTML = '<option value="" disabled>-- No Organizations Found --</option>';
	        }

	        //  Set the current employee's organization ID as selected 
	        if (typeof currentEmployeeData !== 'undefined' && currentEmployeeData.organizationId) {
	            orgSelect.value = currentEmployeeData.organizationId;
	        }

	    } catch (error) {
	        console.error("Failed to fetch organizations:", error);
	        orgSelect.innerHTML = '<option value="" disabled>-- Error Loading Organizations --</option>';
	    }
	}
	// Policy Premium Calculation 
	async function calculateEstimatedPremium(enrollmentId) {
		const result = await apiFetch(`/premium/calculate/${enrollmentId}`, 'GET');


	
		let premium;

		if (typeof result === 'number' ) {
			premium = result; 
		} else {
			premium = result.premiumAmount || result.estimatedPremium; // API returned an object
		}

		if (premium === undefined || premium === null) {
			throw new Error("API response did not contain the premium amount.");
		}

		premium = parseFloat(premium);


		return premium;
	}

	// Update Employee Details (Unchanged)
	async function updateDetails(updateData) {
		const body = {
			name: updateData.name,
			email: updateData.email,
			phone: updateData.phone,
			address: updateData.address,
			designation: updateData.designation,
			dob: updateData.dob,
			organization: { organizationId: updateData.orgId }
		};

		await apiFetch(`employees/update/${employeeId}`, 'PUT', body);
		return { success: true, message: "Details updated successfully." };
	}

	// Policy Enrollment/De-Enrollment
	async function updatePolicyEnrollment(id, action) {
	    let confirmMessage = '';
	    let isConfirmed = false;

	    if (action === 'enroll') {
	        confirmMessage = "Are you sure you want to enroll in this policy?";
	        
			const result = await Swal.fire({
				title: 'Confirm Enrollment',
				text: confirmMessage,
				icon: 'question',
				showCancelButton: true,
				confirmButtonText: 'Yes, Enroll!',
				cancelButtonText: 'No, Cancel'
			});
			isConfirmed = result.isConfirmed; 

	        if (!isConfirmed) {
	            return { success: false, message: "Enrollment cancelled by user." };
	        }

	        const policyId = id; 
	        const body = {
	            employee: { employeeId: employeeId }, 
	            policy: { policyId: policyId },
	            enrollmentDate: new Date().toISOString().split('T')[0],
	            status: 'ACTIVE'
	        };
	        const apiResult = await apiFetch(`enrollments/enroll`, 'POST', body);
	        return { success: true, message: `Enrollment successful! Enrollment ID: ${apiResult.enrollmentId}`, enrollmentId: apiResult.enrollmentId };
	    } else { 
	        confirmMessage = "Are you sure you want to de-enroll from this policy? This action cannot be undone.";
	        
			const result = await Swal.fire({
				title: 'Confirm De-Enrollment',
				text: confirmMessage,
				icon: 'warning',
				showCancelButton: true,
				confirmButtonColor: '#d33',
				confirmButtonText: 'Yes, De-enroll',
				cancelButtonText: 'No, Keep Policy'
			});
			isConfirmed = result.isConfirmed; 

	        if (!isConfirmed) {
	            return { success: false, message: "De-enrollment cancelled by user." };
	        }

	        const enrollmentId = id; 

	        if (!enrollmentId) throw new Error("Invalid enrollment ID provided for de-enrollment.");

	        await apiFetch(`enrollments/cancel/${enrollmentId}`, 'PUT');
	        return { success: true, message: "Policy de-enrollment successful." };
	    }
	}

	//  Claim Submission 
	async function submitClaim(claimData) {
		if (!currentEmployeeData || currentEmployeeData.activePolicies.length === 0) {
			throw new Error("Cannot submit claim: Employee has no active policies.");
		}

		const enrollmentId = currentEmployeeData.activePolicies[0].enrollmentId;

		const body = {
			enrollment: { enrollmentId: enrollmentId },
			claimAmount: claimData.amount,
			claimReason: claimData.description,
			claimDate: new Date().toISOString().split('T')[0]
		};

		const result = await apiFetch(`claims/submit`, 'POST', body);
		return { success: true, claimId: result.claimId, status: result.status || 'Pending' };
	}

	// Get Claim Details 
	async function getClaimDetails(claimId) {
		return await apiFetch(`claims/get/${claimId}`);
	}

	// Function to fetch all claims from the backend
	async function fetchAllClaims() {
		try {
			
			return await apiFetch(`/claims/history`);
		} catch (e) {
			console.error("Error fetching all claims for filtering:", e);
			return [];
		}
	}


	//Filters ALL claims by the employee's Enrollment IDs.
	function filterAndRenderLatestClaims(enrollmentHistory, allClaims) {
		const claimsListElement = document.getElementById('latest-claims-list');
		claimsListElement.innerHTML = '<p class="text-muted small">Processing claims...</p>';

		if (!allClaims || allClaims.length === 0) {
			claimsListElement.innerHTML = '<p class="text-success small">No claims found.</p>';
			return;
		}

		// Get all Enrollment IDs for this employee
		const employeeEnrollmentIds = enrollmentHistory
			.map(e => e.enrollmentId)
			.filter(id => id);

		if (employeeEnrollmentIds.length === 0) {
			claimsListElement.innerHTML = '<p class="text-muted small">No active policies or enrollments to filter claims.</p>';
			return;
		}

		//  Filter claims belonging to this employee's Enrollment IDs
		const filteredClaims = allClaims.filter(claim => {
			const claimEnrollmentId = claim.enrollment?.enrollmentId || claim.enrollmentEntity?.enrollmentId;
			return employeeEnrollmentIds.includes(claimEnrollmentId);
		});

		if (filteredClaims.length > 0) {
			//  Sort by date (newest first) 
			filteredClaims.sort((a, b) => new Date(b.claimDate) - new Date(a.claimDate));
			const latestClaims = filteredClaims;

			// Render to the dashboard (Claim ID only, new line)
			claimsListElement.innerHTML = latestClaims.map(claim => {
				return `
	                <div class="mb-1">
	                    <span class="badge bg-primary fs-6">Claim ID: ${claim.claimId}</span>
	                </div>
	            `;
			}).join('');
		} else {
			claimsListElement.innerHTML = '<p class="text-success small">No claims found.</p>';
		}
	}

	// Deactivate Account (Unchanged)
	async function deactivateAccount() {
		await apiFetch(`employees/delete/${employeeId}`, 'DELETE');
	}



	
		// UI POPULATION AND RENDERERS
	

		function renderEmployeeDetails(employee) {
			if (!employee) return;

			// 1. Employee Details Section
			document.getElementById('user-name-display').textContent = employee.name;


			document.getElementById('detail-employee-id').textContent = employeeId || 'N/A';

			document.getElementById('detail-email').textContent = employee.email;
			document.getElementById('detail-phone').textContent = employee.phone;
			document.getElementById('detail-address').textContent = employee.address;
			document.getElementById('detail-org-id').textContent = employee.orgId;
			document.getElementById('detail-designation').textContent = employee.designation;
			document.getElementById('detail-dob').textContent = employee.dob;

			const updateForm = document.getElementById('update-details-form');
			if (updateForm) {
				

				updateForm.elements['update-name'].value = employee.name || '';
				updateForm.elements['update-email'].value = employee.email || '';
				// ... continue populating the rest of the form fields ...
				updateForm.elements['update-phone'].value = employee.phone || '';
				updateForm.elements['update-address'].value = employee.address || '';
				updateForm.elements['update-designation'].value = employee.designation || '';
				updateForm.elements['update-org-id'].value = employee.orgId || '';
				updateForm.elements['update-dob'].value = employee.dob || '';
			}


			// 2. Active Policies Section 
			const activePoliciesContainer = document.getElementById('active-policies-list');
			const activePolicies = employee.activePolicies;

			// Premium calculation selection dropdown 
			const premiumSelect = document.getElementById('premium-policy-selection');
			premiumSelect.innerHTML = '<option value="" selected disabled>-- Select Active Policy --</option>';
			document.getElementById('calculate-premium-btn').disabled = true;

			if (activePolicies.length === 0) {
				activePoliciesContainer.innerHTML = '<div class="alert alert-info small p-2">You are not currently enrolled in any policy.</div>';
			} else {
				let html = activePolicies.map(enrollment => {
					const policy = enrollment.policy || {};
					const coverageAmount = policy.coverageAmount || 0;
					const coverageDisplay = `$${parseFloat(coverageAmount).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

					// Populate Premium Calculation Dropdown
					const option = document.createElement('option');
					option.value = enrollment.enrollmentId;
					option.textContent = `${policy.policyName} (ID: ${enrollment.enrollmentId})`;
					premiumSelect.appendChild(option);

					return `
	                    <div class="mb-3 p-3 border rounded">
	                        <h6 class="text-success fw-bold">${policy.policyName} <span class="badge bg-success ms-2">Active</span></h6>
	                        <p class="data-label mb-0 small">Enrollment ID: <span>${enrollment.enrollmentId}</span></p>
	                        <p class="data-label mb-0 small">Coverage: <span>${coverageDisplay}</span></p>
	                        <p class="data-label mb-0 small">Type: <span>${policy.policyType}</span></p>
	                    </div>
	                `;
				}).join('');
				activePoliciesContainer.innerHTML = html;
				document.getElementById('calculate-premium-btn').disabled = false;
			}

			// Add listener to enable button on selection
			premiumSelect.addEventListener('change', () => {
				document.getElementById('calculate-premium-btn').disabled = !premiumSelect.value;
				document.getElementById('premium-result-area').innerHTML = ''; // Clear old result
			});


			// 3. Render Enrollment History (Policy View)
			renderEnrollmentHistory(employee.enrollmentHistory);

			// 4. Populate De-Enrollment Dropdown (Policy View)
			const deEnrollSelect = document.getElementById('de-enroll-policy-selection');
			deEnrollSelect.innerHTML = '<option value="" selected disabled>-- Select Active Policy --</option>';
			document.getElementById('de-enroll-policy-btn').disabled = true;

			if (activePolicies.length > 0) {
				activePolicies.forEach(enrollment => {
					const policy = enrollment.policy || {};
					const option = document.createElement('option');
					option.value = enrollment.enrollmentId;
					option.textContent = `${policy.policyName} (ID: ${enrollment.enrollmentId})`;
					deEnrollSelect.appendChild(option);
				});
				
				// Add listener to enable button on selection
				deEnrollSelect.addEventListener('change', () => {
					document.getElementById('de-enroll-policy-btn').disabled = !deEnrollSelect.value;
				});
			}
		}

		// Function to render the history table 
		function renderEnrollmentHistory(history) {
			const historyTableBody = document.getElementById('enrollment-history-table-body');
			if (!historyTableBody) return;

			historyTableBody.innerHTML = '';

			if (!history || history.length === 0) {
				historyTableBody.innerHTML = '<tr><td colspan="5" class="text-center">No previous enrollment history found.</td></tr>';
				return;
			}

			history.forEach(enrollment => {
				const row = historyTableBody.insertRow();

				let statusClass = 'bg-warning';
				if (enrollment.status === 'ACTIVE') statusClass = 'bg-success';
				else if (enrollment.status === 'CANCELLED' || enrollment.status === 'INACTIVE' || enrollment.status === 'EXPIRED') statusClass = 'bg-secondary';

				const policyName = enrollment.policy ? enrollment.policy.policyName : '[Unknown Policy]';
				const coverage = enrollment.policy ? `$${(enrollment.policy.coverageAmount || 0).toLocaleString()}` : '[N/A]';

				row.innerHTML = `
	                <td>${enrollment.enrollmentId}</td>
	                <td>${policyName}</td>
	                <td>${coverage}</td>
	                <td>${enrollment.enrollmentDate || 'N/A'}</td>
	                <td><span class="badge ${statusClass}">${enrollment.status}</span></td>
	            `;
			});
		}


		// Function to render available policy options 
		function renderPolicyOptions(allPolicies, activePolicies) {
			const activePolicyIds = new Set(activePolicies.map(e => e.policy.policyId));
			const availableToEnroll = allPolicies.filter(policy => !activePolicyIds.has(policy.policyId));

			const tableBody = document.getElementById('policy-options-table-body');
			const selectDropdown = document.getElementById('policy-selection');
			tableBody.innerHTML = '';
			selectDropdown.innerHTML = '<option value="" selected disabled>-- Select an Available Policy --</option>';

			if (availableToEnroll.length === 0) {
				tableBody.innerHTML = '<tr><td colspan="4" class="text-center">You are currently enrolled in all available policies.</td></tr>';
				selectDropdown.disabled = true;
				document.getElementById('enroll-policy-btn').disabled = true;
				return;
			}

			selectDropdown.disabled = false;
			document.getElementById('enroll-policy-btn').disabled = false;


			availableToEnroll.forEach(policy => {
				const policyName = policy.policyName || '[No Name]';
				const policyType = policy.policyType || '[N/A]';
				const coverageAmount = policy.coverageAmount || 0;
				const premiumAmount = policy.premiumAmount || 0;

				const coverageDisplay = `$${coverageAmount.toLocaleString()}`;
				const premiumDisplay = `$${premiumAmount.toFixed(2)}`;

				const row = tableBody.insertRow();
				row.innerHTML = `
	                <td>${policyName}</td>
	                <td>${policyType}</td>
	                <td>${coverageDisplay}</td>
	                <td>${premiumDisplay}</td>
	            `;

				const option = document.createElement('option');
				option.value = policy.policyId;
				option.textContent = `${policyName} (${coverageDisplay})`;
				selectDropdown.appendChild(option);
			});
		}

		// NAVIGATION & INITIALIZATION (CRITICALLY MODIFIED)

		function switchView(viewId) {
		    const views = ['dashboard-view', 'policy-view', 'claims-view'];
		    
		    // Hide all view sections and show the target section
		    views.forEach(id => {
		        const viewElement = document.getElementById(id);
		        if (viewElement) viewElement.classList.add('d-none');
		    });
		    
		    const targetView = document.getElementById(viewId);
		    if (targetView) targetView.classList.remove('d-none');

		    //  Remove active class from all navigation links
		    document.querySelectorAll('.navbar-nav .nav-link').forEach(link => link.classList.remove('active'));

		    //  Map view IDs to the correct navigation link IDs
		    const linkMap = {
		        // CHANGED: Use 'nav-home-link' for the Dashboard View
		        'dashboard-view': 'nav-home-link', 
		        'policy-view': 'nav-policy-link',
		        'claims-view': 'nav-claims-link'
		    };
		    
		    // Set the active class on the corresponding link
		    const activeLinkId = linkMap[viewId];
		    if (activeLinkId) document.getElementById(activeLinkId).classList.add('active');
		}
		
		//to initialize the dashboard
		async function initializeDashboard() {
			try {
				
				const [employeeBase, allPolicies, enrollmentHistory, allClaims] = await Promise.all([
					fetchEmployeeBaseDetails(),
					fetchPolicyOptions(), 
					fetchEnrollmentHistory(),
					fetchAllClaims()

				]);

				// Get all active enrollments (list of objects with policy IDs)
				const activeEnrollments = getActiveEnrollments(enrollmentHistory);

				// For each active enrollment, fetch the full policy details if not already present
				const activePoliciesWithDetails = await Promise.all(
					activeEnrollments.map(async enrollment => {
						if (enrollment.policy && enrollment.policy.policyId && !enrollment.policy.coverageAmount) {
							const policyDetails = await fetchPolicyDetails(enrollment.policy.policyId);
							return { ...enrollment, policy: policyDetails };
						}
						return enrollment;
					})
				);

				// Stitching the data into the main state object
				const combinedData = {
					...employeeBase,
					enrollmentHistory: enrollmentHistory,
					activePolicies: activePoliciesWithDetails
				};

				currentEmployeeData = combinedData;
				allPolicyOptions = allPolicies || [];

				// Render UI
				renderEmployeeDetails(currentEmployeeData);
				renderPolicyOptions(allPolicyOptions, currentEmployeeData.activePolicies);
				filterAndRenderLatestClaims(enrollmentHistory, allClaims);

				switchView('dashboard-view');
			} catch (error) {
				console.error("Dashboard initialization failed:", error);
				// Replaced: alert(`An error occurred while loading data: ${error.message}`);
				Swal.fire({
					icon: 'error',
					title: 'Initialization Failed',
					text: `An error occurred while loading dashboard data: ${error.message}`,
					footer: 'Please try refreshing the page.'
				});
			}
		}

		// EVENT LISTENERS

		// Navigation Listeners 
		document.getElementById('nav-dashboard').addEventListener('click', (e) => {
			e.preventDefault();
			switchView('dashboard-view');
			if (currentEmployeeData) renderEmployeeDetails(currentEmployeeData);
		});
		document.getElementById('nav-home-link').addEventListener('click', (e) => {
				e.preventDefault();
				switchView('dashboard-view');
				if (currentEmployeeData) renderEmployeeDetails(currentEmployeeData);
			});
		document.getElementById('nav-policy-link').addEventListener('click', (e) => {
			e.preventDefault();
			switchView('policy-view');
			if (currentEmployeeData) renderEmployeeDetails(currentEmployeeData);
		});
		document.getElementById('nav-claims-link').addEventListener('click', (e) => {
			e.preventDefault();
			switchView('claims-view');
		});

		// PREMIUM CALCULATOR EVENT LISTENER 
		document.getElementById('calculate-premium-btn').addEventListener('click', async () => {
			const resultArea = document.getElementById('premium-result-area');
			const calcButton = document.getElementById('calculate-premium-btn');
			const premiumSelect = document.getElementById('premium-policy-selection');

			const enrollmentId = premiumSelect.value;
			if (!enrollmentId) {
				resultArea.innerHTML = '<div class="alert alert-warning mt-2" role="alert">Please select a policy to calculate premium.</div>';
				return;
			}

			// Find the policy name from the active policies list
			const activeEnrollment = currentEmployeeData.activePolicies.find(e => e.enrollmentId == enrollmentId);
			const policyName = activeEnrollment ? activeEnrollment.policy.policyName : 'Selected Policy';

			resultArea.innerHTML = '<div class="spinner-border spinner-border-sm text-primary me-2" role="status"></div> Calculating...';
			calcButton.disabled = true;

			try {
				const estimatedPremium = await calculateEstimatedPremium(enrollmentId);
				if (estimatedPremium === undefined) {
					throw new Error("API response did not contain the premium amount.");
				}

				const premiumDisplay = estimatedPremium.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 });

				resultArea.innerHTML = `
	                <div class="alert alert-info mt-2" role="alert">
	                    Estimated Monthly Premium for ${policyName}: 
	                    <strong>${premiumDisplay}</strong> (Enrollment ID: ${enrollmentId})
	                </div>
	            `;
			} catch (error) {
				resultArea.innerHTML = `<div class="alert alert-danger mt-2" role="alert">Calculation failed: ${error.message}</div>`;
			} finally {
				calcButton.disabled = false;
			}
		});

		// Using the modal event is generally the safest approach.
			const updateDetailsModal = document.getElementById('updateDetailsModal');

			if (updateDetailsModal) {
			    updateDetailsModal.addEventListener('show.bs.modal', function () {
			        // Call the function every time the modal is opened
			        fetchAndPopulateOrganizations();
			    });
			}
			
			// UPDATE DETAILS EVENT LISTENER 
			document.getElementById('update-details-form').addEventListener('submit', async (e) => {
				e.preventDefault();
				const form = e.target;
				const feedbackArea = document.getElementById('update-feedback');
				const saveButton = form.querySelector('button[type="submit"]');

				const updateData = {
					name: form.elements['update-name'].value,
					email: form.elements['update-email'].value,
					phone: form.elements['update-phone'].value,
					address: form.elements['update-address'].value,
					designation: form.elements['update-designation'].value,
					orgId: form.elements['update-org-id'].value,
					dob: form.elements['update-dob'].value,
				};

				if (!updateData.name || !updateData.email) {
					feedbackArea.innerHTML = '<div class="alert alert-danger mt-3">Name and Email are required fields.</div>';
					return;
				}

				saveButton.disabled = true;
				saveButton.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Saving...';

				try {
					const result = await updateDetails(updateData);

					if (result.success) {
						// Update local state and refresh UI
						currentEmployeeData = { ...currentEmployeeData, ...updateData };
						renderEmployeeDetails(currentEmployeeData);

						Swal.fire({
							icon: 'success',
							title: 'Details Updated!',
							text: result.message,
							timer: 2000,
							showConfirmButton: false
						});
						
						const updateDetailsModal = document.getElementById('updateDetailsModal');
						setTimeout(() => {
							// Hide the modal after a short delay
							if (window.bootstrap && bootstrap.Modal.getInstance(updateDetailsModal)) {
								bootstrap.Modal.getInstance(updateDetailsModal).hide();
							}
						}, 1500);
					}
				} catch (error) {
					feedbackArea.innerHTML = `<div class="alert alert-danger mt-3">Update failed: ${error.message}</div>`;
				} finally {
					saveButton.disabled = false;
					saveButton.innerHTML = 'Save Changes';
				}
			});

			// POLICY ENROLLMENT EVENT LISTENER 
			document.getElementById('enroll-policy-btn').addEventListener('click', async () => {
				const selectedPolicyId = document.getElementById('policy-selection').value;
				const feedbackArea = document.getElementById('policy-management-feedback');
				const enrollButton = document.getElementById('enroll-policy-btn');

				if (!selectedPolicyId) {
					feedbackArea.innerHTML = '<div class="alert alert-warning">Please select a policy from the dropdown to enroll.</div>';
					return;
				}

				enrollButton.disabled = true;
				enrollButton.innerHTML = '<span class="spinner-border spinner-border-sm text-success me-2" role="status"></span> Enrolling...';

				try {
					await updatePolicyEnrollment(parseInt(selectedPolicyId), 'enroll');

					// Re-run initialization logic to get the fresh employee state 
					await initializeDashboard();

					feedbackArea.innerHTML = `<div class="alert alert-success">Enrollment successful! Dashboard refreshed.</div>`;

				} catch (error) {
					feedbackArea.innerHTML = `<div class="alert alert-danger">Enrollment failed: ${error.message}</div>`;
				} finally {
					enrollButton.disabled = false;
					enrollButton.innerHTML = '<i class="fa fa-check-circle me-2"></i> Enroll Policy';
				}
			});

			// POLICY DE-ENROLLMENT EVENT LISTENER 
			document.getElementById('de-enroll-policy-btn').addEventListener('click', async () => {
				const feedbackArea = document.getElementById('policy-management-feedback');
				const deEnrollButton = document.getElementById('de-enroll-policy-btn');
				const selectedEnrollmentId = document.getElementById('de-enroll-policy-selection').value;


				if (!currentEmployeeData || currentEmployeeData.activePolicies.length === 0) {
					feedbackArea.innerHTML = '<div class="alert alert-info">You are not currently enrolled in any policy.</div>';
					return;
				}
				if (!selectedEnrollmentId) {
					feedbackArea.innerHTML = '<div class="alert alert-warning">Please select an active policy to cancel.</div>';
					return;
				}

				deEnrollButton.disabled = true;
				deEnrollButton.innerHTML = '<span class="spinner-border spinner-border-sm text-danger me-2" role="status"></span> Cancelling...';

				try {
					await updatePolicyEnrollment(parseInt(selectedEnrollmentId), 'de-enroll');

					// Re-run initialization logic to get the fresh employee state (policy cancelled)
					await initializeDashboard();

					document.getElementById('de-enroll-policy-selection').value = '';
					feedbackArea.innerHTML = `<div class="alert alert-success">Policy cancellation successful. Dashboard refreshed.</div>`;

				} catch (error) {
					feedbackArea.innerHTML = `<div class="alert alert-danger">Cancellation failed: ${error.message}</div>`;
				} finally {
					deEnrollButton.disabled = false;
					deEnrollButton.innerHTML = '<i class="fa fa-times-circle me-2"></i> Cancel Policy';
				}
			});

			// CLAIM SUBMISSION EVENT LISTENER
			document.getElementById('submit-claim-form').addEventListener('submit', async (e) => {
				e.preventDefault();
				const form = e.target;
				const claimAmount = parseFloat(form.elements['claim-amount'].value);

				if (!currentEmployeeData || currentEmployeeData.activePolicies.length === 0) {
					// Replaced: alert
					Swal.fire({
						icon: 'error',
						title: 'Claim Submission Error',
						text: "Cannot submit a claim. You must be enrolled in at least one active policy."
					});
					return;
				}

				if (isNaN(claimAmount) || claimAmount <= 0) {
					Swal.fire({
						icon: 'error',
						title: 'Invalid Amount',
						text: "Please enter a valid claim amount greater than $0.00."
					});
					return;
				}

				const claimData = {
					amount: claimAmount,
					description: form.elements['claim-type'].value,
				};

				const submitButton = form.querySelector('button[type="submit"]');
				submitButton.disabled = true;
				submitButton.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Submitting...';

				try {
					const result = await submitClaim(claimData);
					
					Swal.fire({
						icon: 'success',
						title: 'Claim Submitted!',
						html: `Claim submitted successfully! Your **Claim ID** is: <strong>${result.claimId}</strong>`,
					});
					
					await initializeDashboard();
					form.reset();
				} catch (error) {
					Swal.fire({
						icon: 'error',
						title: 'Submission Failed',
						text: `An error occurred during claim submission: ${error.message}`
					});
				} finally {
					submitButton.disabled = false;
					submitButton.innerHTML = '<i class="fa fa-upload me-2"></i> Submit Claim';
				}
			});

			// CLAIM TRACKING EVENT LISTENER (Unchanged logic)
			document.getElementById('get-claim-details-btn').addEventListener('click', async () => {
				const claimId = document.getElementById('claim-id-search').value.trim();
				const detailsOutput = document.getElementById('claim-details-output');
				const statusDisplay = document.getElementById('claim-status-display');

				if (!claimId) {
					detailsOutput.innerHTML = '<p class="text-danger">Please enter a Claim ID.</p>';
					statusDisplay.textContent = 'N/A';
					statusDisplay.className = 'badge bg-secondary';
					return;
				}

				detailsOutput.innerHTML = '<div class="spinner-border spinner-border-sm text-primary me-2" role="status"></div> Searching...';
				statusDisplay.textContent = 'Searching...';
				statusDisplay.className = 'badge bg-info';

				try {
					const claim = await getClaimDetails(claimId);

					if (claim) {
						let statusClass = 'bg-secondary'; 

						// Ensure status is uppercase and defaults to 'SUBMITTED' if missing/null
						const status = (claim.claimStatus || 'SUBMITTED').toUpperCase();

						switch (status) {
							case 'APPROVED':
								statusClass = 'bg-success';
								break;
							case 'REJECTED': // Using REJECTED as DENIED is less common in APIs
							case 'DENIED':
								statusClass = 'bg-danger';
								break;
							case 'SUBMITTED':
							case 'PENDING':
								statusClass = 'bg-warning text-dark';
								break;
							default:
								statusClass = 'bg-info'; // Use info for a status we don't recognize
						}

						statusDisplay.textContent = status;
						statusDisplay.className = `badge ${statusClass}`;
						const enrollmentId = claim.enrollment?.enrollmentId || 'N/A';
						const policyId = claim.enrollment?.policy?.policyId || 'N/A';


						let detailsHTML = `
		                    <p class="data-label">Claim ID: <span>${claim.claimId}</span></p>
							<p class="data-label">Employee Name: </span>${currentEmployeeData.name}</span></p>
							<p class="data-label">Enrollment ID: <span>${enrollmentId}</span></p>
							<p class="data-label">Policy ID: </span>${policyId}</span></p>
		                    <p class="data-label">Reason: <span>${claim.claimReason}</span></p>
		                    <p class="data-label">Amount Claimed: <span>$${parseFloat(claim.claimAmount).toFixed(2)}</span></p>
		                    <p class="data-label">Submitted On: <span>${claim.claimDate}</span></p>
		                `;

						if (claim.status === 'APPROVED' && claim.processedAmount) {
							detailsHTML += `<p class="data-label fw-bold text-success">Amount Processed: <span>$${parseFloat(claim.processedAmount).toFixed(2)}</span></p>`;
						}

						detailsOutput.innerHTML = detailsHTML;

					} else {
						statusDisplay.textContent = 'Not Found';
						statusDisplay.className = 'badge bg-danger';
						detailsOutput.innerHTML = '<p class="text-danger">No claim found with that ID.</p>';
					}
				} catch (error) {
					detailsOutput.innerHTML = `<p class="text-danger">Access Restricted, you can only view your claims</p>`;
					statusDisplay.textContent = 'Error';
					statusDisplay.className = 'badge bg-danger';
				}
			});

			// LOGOUT & DEACTIVATE ACCOUNT
			document.getElementById('action-logout')?.addEventListener('click', async () => {

				Swal.fire({
					icon: 'info',
					title: 'Logging Out...',
					text: 'Processing secure logout.',
					toast: true,
					position: 'top-end',
					showConfirmButton: false,
					timer: 1500
					
				});

				try {
					const response = await fetch('/employees/logout', {
						method: 'GET' 
					});

					if (response.ok) {

						// Clean up client-side storage
						localStorage.removeItem('employeeId');
						localStorage.removeItem('userRole');
						
						Swal.fire({
							icon: 'success',
							title: 'Logout Successful',
							text: 'You have been securely logged out.',
							showConfirmButton: false,
							timer: 1000
						}).then(() => {
							window.location.replace('/index.html');
						});

					} else {
						// Handle server-side error during logout 
						console.error("Logout failed on server. Status:", response.status);
						
						Swal.fire({
							icon: 'error',
							title: 'Logout Error',
							text: 'Error logging out. Redirecting to home page.',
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
						text: 'Network error. Redirecting to home page.',
					}).then(() => {
						window.location.href = '/index.html';
					});
				}
			});

			document.getElementById('confirm-deactivate-btn').addEventListener('click', async () => {
				const modalElement = document.getElementById('deactivateConfirmModal');
				const confirmButton = document.getElementById('confirm-deactivate-btn');
				confirmButton.disabled = true;
				confirmButton.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Deactivating...';

				try {
					await deactivateAccount();
					
					Swal.fire({
						icon: 'success',
						title: 'Account Deactivated',
						text: 'Account Deactivation successful. Logging you out now.',
						showConfirmButton: false,
						timer: 1500
					});
					
					const response = await fetch('/employees/logout', {
						method: 'GET' // Or POST, based on your backend definition
					});

					if (response.ok) {

						//  Clean up client-side storage
						localStorage.removeItem('employeeId');
						localStorage.removeItem('role');
												
						if (window.bootstrap && bootstrap.Modal.getInstance(modalElement)) {
							bootstrap.Modal.getInstance(modalElement).hide();
						}
						window.location.replace('/index.html');
					}
				} catch (error) {
					Swal.fire({
						icon: 'error',
						title: 'Deactivation Failed',
						text: `Account Deactivation failed: ${error.message}`
					});
				} finally {
					confirmButton.disabled = false;
					confirmButton.innerHTML = 'Yes, Deactivate';
				}
			});


			initializeDashboard();
		});