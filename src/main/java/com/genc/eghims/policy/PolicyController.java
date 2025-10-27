package com.genc.eghims.policy;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/policy")
public class PolicyController {

    private static final Logger logger = LoggerFactory.getLogger(PolicyController.class);

    @Autowired
    private PolicyService policyService;

    //Create policy
    @PostMapping("/create")
    public ResponseEntity<Object> createPolicy(@RequestBody PolicyEntity policy, HttpSession httpSession) {
        String role = (String) httpSession.getAttribute("Role");
        //role restriction
    	logger.info("Create policy request received. Role: {}",role);
        if (role.equals("HR") || role.equals("EMPLOYEE")) {
            logger.warn("Access denied for role: {} during policy creation.", role);
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Access Restricted");
        }

        PolicyEntity createdPolicy = policyService.createPolicy(policy);
        logger.info("Policy created successfully with ID: {}", createdPolicy.getPolicyId());
        return ResponseEntity.ok(createdPolicy);
    }

    //Update policy
    @PutMapping("/update/{id}")
    public ResponseEntity<Object> updatePolicy(@PathVariable int id, @RequestBody PolicyEntity policy, HttpSession httpSession) {
        String role = (String) httpSession.getAttribute("Role");
        logger.info("Update policy request for ID: {} by role: {}", id, role);

        //role restriction
        if (role.equals("HR") || role.equals("EMPLOYEE")) {
            logger.warn("Access denied for role: {} during policy update.", role);
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Access Restricted");
        }

        PolicyEntity updatedPolicy = policyService.updatePolicy(id, policy);
        logger.info("Policy updated successfully for ID: {}", id);
        return ResponseEntity.ok(updatedPolicy);
    }

    //delete policy
    @DeleteMapping("/delete/{id}")
    public ResponseEntity<Object> deletePolicy(@PathVariable int id, HttpSession httpSession) {
        String role = (String) httpSession.getAttribute("Role");
        logger.info("Delete policy request for ID: {} by role: {}", id, role);

        //role restriction
        if (role.equals("HR") || role.equals("EMPLOYEE")) {
            logger.warn("Access denied for role: {} during policy deletion.", role);
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Access Restricted");
        }

        policyService.deletePolicy(id);
        logger.info("Policy deleted successfully for ID: {}", id);
        return ResponseEntity.ok("Policy deleted successfully");
    }

    //get all policies
    @GetMapping("/getAll")
    public ResponseEntity<List<PolicyEntity>> getAllPolicies(HttpSession httpSession) {
        logger.info("Fetching all policies.");
        List<PolicyEntity> policies = policyService.getAllPolicies();
        logger.info("Total policies retrieved: {}", policies.size());
        return ResponseEntity.ok(policies);
    }

    //get policy by id
    @GetMapping("/get/{id}")
    public ResponseEntity<PolicyEntity> getPolicyById(@PathVariable int id, HttpSession httpSession) {
        logger.info("Fetching policy by ID: {}", id);
        PolicyEntity policy = policyService.getPolicyById(id);
        logger.info("Policy retrieved for ID: {}", id);
        return ResponseEntity.ok(policy);
    }
}
