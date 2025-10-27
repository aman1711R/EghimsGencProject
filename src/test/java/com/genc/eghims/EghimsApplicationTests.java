package com.genc.eghims;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import com.genc.eghims.employee.EmployeeDTO;
import com.genc.eghims.employee.EmployeeService;

@SpringBootTest
public class EghimsApplicationTests {

	@Autowired
	private EmployeeService employeeService;
	
	@Test
	void testEmployeeLoginSuccess() {
		//Testing for Successful Login
		EmployeeDTO result = employeeService.login("vinay@gmail.com","12345678");
		assertNotNull(result);
		assertEquals("vinay@gmail.com", result.getEmail());
	}

	@Test
	void testEmployeeLoginFailure() {
		//Testing for Failed Login
		assertThrows(RuntimeException.class, () -> {
			employeeService.login("ayush@gmail.com", "12341234");
		});
	}

}
