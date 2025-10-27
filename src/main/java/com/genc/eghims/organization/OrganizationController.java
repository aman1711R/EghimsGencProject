package com.genc.eghims.organization;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/organizations")
public class OrganizationController {

    private static final Logger logger = LoggerFactory.getLogger(OrganizationController.class);

    @Autowired
    private OrganizationService organizationService;

    //Create organization
    @PostMapping("/add")
    public ResponseEntity<Object> createOrganization(@RequestBody OrganizationEntity organization, HttpSession httpSession) {
        String role = (String) httpSession.getAttribute("Role");
        logger.info("Create organization request received. Role: {}", role);

        //role restriction
        if (role.equals("HR") || role.equals("EMPLOYEE")) {
            logger.warn("Access denied for role: {} during organization creation.", role);
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Access Restricted");
        }

        OrganizationEntity entity = organizationService.createOrganization(organization);
        logger.info("Organization created successfully with ID: {}", entity.getOrganizationId());
        return ResponseEntity.ok(entity);
    }

    //Update organization details
    @PutMapping("/update/{id}")
    public ResponseEntity<Object> updateOrganization(@PathVariable int id, @RequestBody OrganizationEntity organization, HttpSession httpSession) {
        String role = (String) httpSession.getAttribute("Role");
        logger.info("Update organization request for ID: {} by role: {}", id, role);

        //role restriction
        if (role.equals("HR") || role.equals("EMPLOYEE")) {
            logger.warn("Access denied for role: {} during organization update.", role);
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Access Restricted");
        }

        OrganizationEntity entity = organizationService.updateOrganization(id, organization);
        logger.info("Organization updated successfully for ID: {}", id);
        return ResponseEntity.ok(entity);
    }

    //Delete organization
    @DeleteMapping("/delete/{id}")
    public ResponseEntity<Object> deleteOrganization(@PathVariable int id, HttpSession httpSession) {
        String role = (String) httpSession.getAttribute("Role");
        logger.info("Delete organization request for ID: {} by role: {}", id, role);
        //role restriction
        if (role.equals("HR") || role.equals("EMPLOYEE")) {
            logger.warn("Access denied for role: {} during organization deletion.", role);
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Access Restricted");
        }

        organizationService.deleteOrganization(id);
        logger.info("Organization deleted successfully for ID: {}", id);
        return ResponseEntity.ok("Organization deleted successfully");
    }

    //Get organization details by id
    @GetMapping("/get/{id}")
    public ResponseEntity<Object> getOrganizationById(@PathVariable int id, HttpSession httpSession) {
        String role = (String) httpSession.getAttribute("Role");
        logger.info("Get organization by ID request for ID: {} by role: {}", id, role);
        //role restriction
        if (role.equals("EMPLOYEE")) {
            logger.warn("Access denied for EMPLOYEE role to view organization ID: {}", id);
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Access Restricted");
        }

        OrganizationEntity entity = organizationService.getOrganizationById(id);
        logger.info("Organization details retrieved for ID: {}", id);
        return ResponseEntity.ok(entity);
    }

  //Get all organization details
    @GetMapping("/getAll")
    public ResponseEntity<Object> getAllOrganizations(HttpSession httpSession) {
        String role = (String) httpSession.getAttribute("Role");
        logger.info("Get all organizations request by role: {}", role);
        

        List<OrganizationEntity> entity = organizationService.getAllOrganizations();
        logger.info("Total organizations retrieved: {}", entity.size());
        return ResponseEntity.ok(entity);
    }
}