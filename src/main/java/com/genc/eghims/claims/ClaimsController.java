package com.genc.eghims.claims;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/claims")
public class ClaimsController {

    private static final Logger logger = LoggerFactory.getLogger(ClaimsController.class);

    @Autowired
    private ClaimsService claimService;

    //Claim Submission
    @PostMapping("/submit")
    public ResponseEntity<Object> submitClaim(@Validated @RequestBody ClaimsEntity claim, HttpSession httpSession) {
        String role = (String) httpSession.getAttribute("Role");
        logger.info("Submit claim request received. Role: {}", role);

        //role restriction
        if (role.equals("HR")) {
            logger.warn("Access denied for HR role during claim submission.");
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Access Restricted");
        }

        ClaimsEntity savedClaim = claimService.submitClaim(claim);
        logger.info("Claim submitted successfully. Claim ID: {}", savedClaim.getClaimId());
        return ResponseEntity.ok(savedClaim);
    }

    //Get claims
    @GetMapping("get/{id}")
    public ResponseEntity<Object> getClaimDetails(@PathVariable Long id, HttpSession httpSession) {
        String role = (String) httpSession.getAttribute("Role");
        int employeeId = (int) httpSession.getAttribute("EmployeeId");

        logger.info("Fetching claim details for ID: {} by employeeId: {}", id, employeeId);

        ClaimsEntity claimsEntity = claimService.getClaimDetails(id).orElse(null);

        //role restriction
        if (claimsEntity == null) {
            logger.error("Claim not found for ID: {}", id);
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Claim not found.");
        }

        if (role.equals("EMPLOYEE")) {
            int ownerId = claimsEntity.getEnrollment().getEmployee().getEmployeeId();
            if (employeeId != ownerId) {
                logger.warn("Employee {} attempted to access claim owned by employee {}", employeeId, ownerId);
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Access Restricted: You can only view your own claims.");
            }
        }

        logger.info("Claim details retrieved successfully for ID: {}", id);
        return ResponseEntity.ok(claimsEntity);
    }

    //update claims
    @PutMapping("update/{id}")
    public ResponseEntity<Object> updateClaimStatus(@PathVariable Long id,
                                                    @RequestParam ClaimsEntity.ClaimStatus status,
                                                    HttpSession httpSession) {
        String role = (String) httpSession.getAttribute("Role");
        logger.info("Update claim status request for ID: {} with status: {} by role: {}", id, status, role);
        //role restriction
        if (role.equals("HR") || role.equals("EMPLOYEE")) {
            logger.warn("Access denied for role: {} during claim status update.", role);
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Access Restricted");
        }

        ClaimsEntity updatedClaim = claimService.updateClaimStatus(id, status);
        logger.info("Claim status updated successfully for ID: {} to {}", id, status);
        return ResponseEntity.ok(updatedClaim);
    }

    //get all claims
    @GetMapping("/history")
    public ResponseEntity<List<ClaimsEntity>> listAllClaims(HttpSession httpSession) {
        logger.info("Fetching claim history.");
        List<ClaimsEntity> list = claimService.listAllClaims();
        logger.info("Total claims retrieved: {}", list.size());
        return ResponseEntity.ok(list);
    }
}