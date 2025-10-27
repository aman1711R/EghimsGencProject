package com.genc.eghims.employee;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@RestController
@RequestMapping("/employees")
public class EmployeeController {

    private static final Logger logger = LoggerFactory.getLogger(EmployeeController.class);

	@Autowired
	private EmployeeService employeeService;

	//Register employee
	@PostMapping("/register")
	public ResponseEntity<Object> registerEmployee(@Valid @RequestBody EmployeeEntity employee,
			BindingResult bindingResult) {
        logger.info("Request to register new employee received for email: {}", employee.getEmail());
		Map<String, Object> map = new HashMap<>();
		
		//Validation check
		if (bindingResult.hasErrors()) {
            logger.warn("Validation errors found during employee registration.");
			bindingResult.getFieldErrors().forEach(error -> {
				map.put(error.getField(), error.getDefaultMessage());
			});
			return ResponseEntity.badRequest().body(map);
		}
		try {
			EmployeeEntity saved = employeeService.registerEmployee(employee);
            logger.info("Employee registration successful. ID: {}", saved.getEmployeeId());
			return ResponseEntity.ok(saved);
		} catch (IllegalArgumentException e) {
            logger.error("Registration failed due to: {}", e.getMessage());
			map.put("message", e.getMessage());
			return ResponseEntity.badRequest().body(map);

		}
	}

	//Get employee details by id
	@GetMapping("/get/{id}")
	public ResponseEntity<Object> getEmployeeDetails(@PathVariable int id, HttpSession httpSession) {
        String role = (String) httpSession.getAttribute("Role");
        int employeeId = (int) httpSession.getAttribute("EmployeeId");
        logger.info("Request to fetch employee ID: {} by user ID: {} with Role: {}", id, employeeId, role);

        //role restriction
		if (role.equals("EMPLOYEE") && (id != employeeId)) {
            logger.warn("Access denied: Employee role tried to access another user's details (ID: {})", id);
			return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Access Restricted");
		}
		EmployeeEntity employeeEntity = employeeService.getEmployeeDetails(id);
        logger.debug("Employee details fetched for ID: {}", id);
		return ResponseEntity.ok(employeeEntity);

	}

	//Get all employees details
	@GetMapping("/getAll")
	public ResponseEntity<Object> getAllEmployeeDetails(HttpSession httpSession) {
		String role = (String) httpSession.getAttribute("Role");
        //role restriction
		logger.info("Request to fetch all employees received from user with Role: {}", role);
		if (role.equals("EMPLOYEE")) {
            logger.warn("Access denied: Employee role attempted to fetch all employee details.");
			return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Access Restricted");
		}
		List<EmployeeEntity> list = employeeService.getAllEmployeeDetails();
        logger.info("Successfully fetched {} employee records.", list.size());
		return ResponseEntity.ok(list);
	}

	//update employee details
	@PutMapping("/update/{id}")
	public ResponseEntity<Object> updateEmployeeProfile(@PathVariable int id, @RequestBody EmployeeEntity employee,HttpSession httpSession) {
		String role = (String) httpSession.getAttribute("Role");
		int employeeId = (int) httpSession.getAttribute("EmployeeId");
        logger.info("Request to update employee ID: {} received from user ID: {} with Role: {}", id, employeeId, role);

        //role restriction
		if (role.equals("EMPLOYEE") && (id != employeeId)) {
            logger.warn("Access denied: Employee role tried to update another user's profile (ID: {})", id);
			return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Access Restricted");
		}
		if (role.equals("HR")) {
            logger.warn("Access denied: HR role attempted profile update (ID: {})", id);
			return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Access Restricted");
		}
		EmployeeEntity employeeEntity= employeeService.updateEmployeeProfile(id, employee);
        logger.info("Employee profile updated successfully for ID: {}", id);
		return ResponseEntity.ok(employeeEntity);

		
	}

	//delete employee
	@DeleteMapping("/delete/{employeeId}")
	public ResponseEntity<Object> deleteEmployee(@PathVariable int employeeId,HttpSession httpSession) {
		String role = (String) httpSession.getAttribute("Role");
		int empId = (int) httpSession.getAttribute("EmployeeId");
        logger.info("Request to delete employee ID: {} received from user ID: {} with Role: {}", employeeId, empId, role);

        //role restriction
		if (role.equals("EMPLOYEE") && (empId != employeeId)) {
            logger.warn("Access denied: Employee role tried to delete another employee (ID: {})", employeeId);
			return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Access Restricted");
		}
		if (role.equals("HR")) {
            logger.warn("Access denied: HR role attempted employee deletion (ID: {})", employeeId);
			return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Access Restricted");
		}
		employeeService.deleteEmployee(employeeId);
        logger.info("Employee deleted successfully: ID: {}", employeeId);
		return ResponseEntity.noContent().build();
	}

	//Login Part
	@PostMapping("/login")
	public ResponseEntity<Object> login(@RequestBody EmployeeDTO employeeEntity, HttpSession httpSession) {
        logger.info("Login attempt for email: {}", employeeEntity.getEmail());
		EmployeeDTO employeeDTO = employeeService.login(employeeEntity.getEmail(), employeeEntity.getPassword());

		//checking for session already existing or not before login
        if (httpSession.getAttribute("EmployeeId") != null) {
            logger.warn("User attempted to log in while already having an active session (ID: {}). Invalidating session.", httpSession.getAttribute("EmployeeId"));
			httpSession.invalidate();
           return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Already Logged In. Destroying the previous session, Please log in again");
	   }

        //Successful login and HTTPsession creation
		if (employeeDTO != null) {
			httpSession.setAttribute("EmployeeId", employeeDTO.getEmployeeId());
			httpSession.setAttribute("Email", employeeDTO.getEmail());
			httpSession.setAttribute("Role", employeeDTO.getRole());
            logger.info("Login successful. New session created for Employee ID: {}", employeeDTO.getEmployeeId());
			return ResponseEntity.ok(employeeDTO);
		} else {
            logger.warn("Login failed for email: {} - Invalid credentials returned from service.", employeeEntity.getEmail());
			return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Invalid email or password");
		}
	}

	//Logout part
	@GetMapping("/logout")
	public ResponseEntity<Object> logout(HttpSession httpSession) {
		int empId = (int) httpSession.getAttribute("EmployeeId");
		//invalidating the session
		if (httpSession != null) {
			httpSession.invalidate();
            logger.info("Session successfully invalidated for Employee ID: {}", empId);
		}
		return ResponseEntity.ok("Logout Successful");
	}
}