package com.genc.eghims.enrollment;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import jakarta.servlet.http.HttpSession;

import java.util.List;

@RestController
@RequestMapping("/enrollments")
public class EnrollmentController {

    private static final Logger logger = LoggerFactory.getLogger(EnrollmentController.class);

    @Autowired
    EnrollmentService enrollmentService;

    //Enrollment
    @PostMapping("/enroll")
    public ResponseEntity<Object> enrollInPolicy(@RequestBody EnrollmentEntity enrollment, HttpSession httpSession) {
        String role = (String) httpSession.getAttribute("Role");
        logger.info("Enroll request received for employeeId: {}", enrollment.getEmployee().getEmployeeId());

        //role restriction
        if (role.equals("HR")) {
            logger.warn("Access denied for HR role during enrollment.");
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Access Restricted");
        }

        EnrollmentEntity saved = enrollmentService.enrollInPolicy(enrollment);
        logger.info("Enrollment successful. Enrollment ID: {}", saved.getEnrollmentId());
        return ResponseEntity.ok(saved);
    }

    //Get Enrollment Details by Employee Id
    @GetMapping("/employee/{employeeId}")
    public ResponseEntity<Object> getEnrolledPolicies(@PathVariable int employeeId, HttpSession httpSession) {
        String role = (String) httpSession.getAttribute("Role");
        int id = (int) httpSession.getAttribute("EmployeeId");

        logger.info("Fetching enrolled policies for employeeId: {} by role: {}", employeeId, role);
        //role restriction
        if (role.equals("EMPLOYEE") && (employeeId != id)) {
            logger.warn("Access denied for employeeId: {} trying to access another employee's policies.", id);
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Access Restricted");
        }

        List<EnrollmentEntity> list = enrollmentService.getEnrolledPolicies(employeeId);
        logger.info("Total enrolled policies retrieved: {}", list.size());
        return ResponseEntity.ok(list);
    }

    //De-enrollment
    @PutMapping("/cancel/{enrollmentId}")
    public ResponseEntity<Object> cancelEnrollment(@PathVariable int enrollmentId, HttpSession httpSession) {
        String role = (String) httpSession.getAttribute("Role");
        int employeeId = (int) httpSession.getAttribute("EmployeeId");

        logger.info("Cancel enrollment request for enrollmentId: {} by employeeId: {}", enrollmentId, employeeId);

        //role restriction
        if (role.equals("EMPLOYEE")) {
            List<EnrollmentEntity> list = enrollmentService.getEnrolledPolicies(employeeId);
            boolean access = list.stream()
                    .anyMatch(e -> e.getEnrollmentId() == enrollmentId);
            if (!access) {
                logger.warn("Access denied for employeeId: {} to cancel enrollmentId: {}", employeeId, enrollmentId);
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Access Restricted");
            }
        }

        EnrollmentEntity enrollmentEntity = enrollmentService.cancelEnrollment(enrollmentId);
        logger.info("Enrollment cancelled successfully for enrollmentId: {}", enrollmentId);
        return ResponseEntity.ok(enrollmentEntity);
    }

    //Get All enrollment details
    @GetMapping("/getAll")
    public ResponseEntity<Object> getAllEnrollment(HttpSession httpSession) {
        String role = (String) httpSession.getAttribute("Role");
        logger.info("Fetching all enrollments by role: {}", role);

        //role restriction
        if (role.equals("EMPLOYEE")) {
            logger.warn("Access denied for EMPLOYEE role to fetch all enrollments.");
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Access Restricted");
        }

        List<EnrollmentEntity> list = enrollmentService.getAllEnrolledPolicies();
        logger.info("Total enrollments retrieved: {}", list.size());
        return ResponseEntity.ok(list);
    }
}
