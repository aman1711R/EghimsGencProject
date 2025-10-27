package com.genc.eghims.calculator;

import com.genc.eghims.enrollment.EnrollmentEntity;
import com.genc.eghims.enrollment.EnrollmentRepository;
import com.genc.eghims.enrollment.EnrollmentService;

import jakarta.servlet.http.HttpSession;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/premium")
public class PremiumCalculatorController {

    private static final Logger logger = LoggerFactory.getLogger(PremiumCalculatorController.class);

    @Autowired
    private PremiumCalculatorService premiumCalculatorService;

    @Autowired
    private EnrollmentRepository enrollmentRepository;

    @Autowired
    private EnrollmentService enrollmentService;

    //calculate premium
    @GetMapping("/calculate/{enrollmentId}")
    public ResponseEntity<Object> calculatePremium(@PathVariable int enrollmentId, HttpSession httpSession) {
        logger.info("Calculating premium for enrollmentId: {}", enrollmentId);

        String role = (String) httpSession.getAttribute("Role");
        int employeeId = (int) httpSession.getAttribute("EmployeeId");

        logger.debug("Session details - Role: {}, EmployeeId: {}", role, employeeId);

        //role restriction
        if (role.equals("EMPLOYEE")) {
            List<EnrollmentEntity> list = enrollmentService.getEnrolledPolicies(employeeId);
            boolean access = list.stream()
                    .anyMatch(e -> e.getEnrollmentId() == enrollmentId);
            if (!access) {
                logger.warn("Access denied for employeeId: {} on enrollmentId: {}", employeeId, enrollmentId);
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Access Restricted");
            }
        }

        EnrollmentEntity enrollment = enrollmentRepository.findById(enrollmentId)
                .orElseThrow(() -> {
                    logger.error("Enrollment not found with ID: {}", enrollmentId);
                    return new RuntimeException("Enrollment not found with ID: " + enrollmentId);
                });

        double premium = premiumCalculatorService.calculatePremium(enrollment);
        logger.info("Premium calculated for enrollmentId {}: {}", enrollmentId, premium);

        return ResponseEntity.ok(premium);
    }
}