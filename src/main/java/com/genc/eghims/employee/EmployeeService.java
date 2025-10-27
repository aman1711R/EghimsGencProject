package com.genc.eghims.employee;

import java.util.Base64;
import java.util.List;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Service
public class EmployeeService {

    private static final Logger logger = LoggerFactory.getLogger(EmployeeService.class);

	@Autowired
	private EmployeeRepository employeeRepository;

	@Value("${admin.email}")
	private String adminEmail;

	@Value("${admin.password}")
	private String adminPassword;

	@Value("${hr.email}")
	private String hrEmail;

	@Value("${hr.password}")
	private String hrPassword;

	public EmployeeEntity registerEmployee(EmployeeEntity employee) {
        logger.info("Attempting to register new employee with email: {}", employee.getEmail());

		// Check for duplicate email
		if (employeeRepository.existsByEmail(employee.getEmail())) {
            logger.warn("Registration failed: Email already registered: {}", employee.getEmail());
			throw new IllegalArgumentException("Email already registered.");
		}

		EmployeeEntity savedEmployee = employeeRepository.save(employee);
        logger.info("Successfully registered employee with ID: {}", savedEmployee.getEmployeeId());
        return savedEmployee;
	}

	public EmployeeEntity getEmployeeDetails(int id) {
        logger.debug("Fetching employee details for ID: {}", id);
		return employeeRepository.findById(id).orElse(null);
	}

	public EmployeeEntity updateEmployeeProfile(int id, EmployeeEntity updatedEmployee) {
        logger.info("Attempting to update employee profile for ID: {}", id);
		EmployeeEntity existing = employeeRepository.findById(id).orElse(null);
		if (existing != null) {
			existing.setName(updatedEmployee.getName());
			existing.setEmail(updatedEmployee.getEmail());
			existing.setPhone(updatedEmployee.getPhone());
			existing.setAddress(updatedEmployee.getAddress());
			existing.setDesignation(updatedEmployee.getDesignation());
			existing.setOrganization(updatedEmployee.getOrganization());
            
            EmployeeEntity saved = employeeRepository.save(existing);
            logger.info("Successfully updated employee profile for ID: {}", id);
			return saved;
		}
        logger.warn("Update failed: Employee not found with ID: {}", id);
		return null;
	}


	public void deleteEmployee(int employeeId) {
        logger.info("Attempting to delete employee with ID: {}", employeeId);
		if (!employeeRepository.existsById(employeeId)) {
            logger.error("Deletion failed: Employee not found with ID: {}", employeeId);
			throw new RuntimeException("Employee not found with ID: " + employeeId);
		}
		employeeRepository.deleteById(employeeId);
        logger.info("Successfully deleted employee with ID: {}", employeeId);
	}

	public List<EmployeeEntity> getAllEmployeeDetails() {
        logger.debug("Fetching all employee details.");
		return employeeRepository.findAll();
	}

	public EmployeeDTO login(String email, String password) {
        logger.info("Attempting login for email: {}", email);

		// 1. Check for ADMIN Login
		if (email.equals(adminEmail) && password.equals(adminPassword)) {
			EmployeeDTO adminUser = new EmployeeDTO(); 
			adminUser.setEmail(adminEmail);
			adminUser.setEmployeeId(1);
			adminUser.setRole("ADMIN");
            logger.info("Admin login successful.");
			return adminUser;
		}

		// 2. Check for HR Login
		else if (email.equals(hrEmail) && password.equals(hrPassword)) {
			EmployeeDTO hrUser = new EmployeeDTO(); 
			hrUser.setEmail(hrEmail);
			hrUser.setEmployeeId(1);
			hrUser.setRole("HR"); 
            logger.info("HR login successful.");
			return hrUser;
		}

		// 3. Check for Database Employee
		else {
			Optional<EmployeeEntity> employee = employeeRepository.findByEmail(email);
            logger.debug("Encoding password for comparison for email: {}", email);
            String encryptedPassword = Base64.getEncoder().encodeToString(password.getBytes());
			if (employee.isPresent() && employee.get().getPassword().equals(encryptedPassword)) {
				EmployeeDTO employeeUser = new EmployeeDTO();
				employeeUser.setEmail(employee.get().getEmail());
				employeeUser.setEmployeeId(employee.get().getEmployeeId());
				employeeUser.setRole("EMPLOYEE"); 
                logger.info("Employee login successful for ID: {}", employeeUser.getEmployeeId());
				return employeeUser;
			} else {
                logger.warn("Login failed for email: {} - Invalid credentials or employee not found.", email);
				throw new RuntimeException("Invalid email or password");
			}
		}
	}
}