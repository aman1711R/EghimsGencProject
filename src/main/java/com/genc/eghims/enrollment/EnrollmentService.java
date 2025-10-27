package com.genc.eghims.enrollment;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class EnrollmentService {

    private static final Logger logger = LoggerFactory.getLogger(EnrollmentService.class);

    @Autowired
    EnrollmentRepository enrollmentRepository;

    public EnrollmentEntity enrollInPolicy(EnrollmentEntity enrollment) {
        logger.info("Enrolling employee ID: {} into policy ID: {}", enrollment.getEmployee().getEmployeeId(), 
                    enrollment.getPolicy().getPolicyId());
        enrollment.setStatus(EnrollmentEntity.EnrollmentStatus.ACTIVE);
        EnrollmentEntity savedEnrollment = enrollmentRepository.save(enrollment);
        logger.info("Enrollment successful with ID: {}", savedEnrollment.getEnrollmentId());
        return savedEnrollment;
    }

    public List<EnrollmentEntity> getEnrolledPolicies(int employeeId) {
        logger.info("Fetching enrolled policies for employee ID: {}", employeeId);
        List<EnrollmentEntity> enrollments = enrollmentRepository.findByEmployeeEmployeeId(employeeId);
        logger.debug("Total policies found: {}", enrollments.size());
        return enrollments;
    }

    public EnrollmentEntity cancelEnrollment(int enrollmentId) {
        logger.info("Cancelling enrollment with ID: {}", enrollmentId);
        EnrollmentEntity enrollment = enrollmentRepository.findById(enrollmentId)
                .orElseThrow(() -> {
                    logger.error("Enrollment not found for ID: {}", enrollmentId);
                    return new RuntimeException("Enrollment not found");
                });
        enrollment.setStatus(EnrollmentEntity.EnrollmentStatus.CANCELLED);
        EnrollmentEntity cancelledEnrollment = enrollmentRepository.save(enrollment);
        logger.info("Enrollment cancelled for ID: {}", cancelledEnrollment.getEnrollmentId());
        return cancelledEnrollment;
    }

    public List<EnrollmentEntity> getAllEnrolledPolicies() {
        logger.info("Fetching all enrolled policies");
        List<EnrollmentEntity> allEnrollments = enrollmentRepository.findAll();
        logger.debug("Total enrollments found: {}", allEnrollments.size());
        return allEnrollments;
    }
}