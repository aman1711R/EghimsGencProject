package com.genc.eghims.organization;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Service
public class OrganizationService {

    private static final Logger log = LoggerFactory.getLogger(OrganizationService.class);

    @Autowired
    private OrganizationRepository organizationRepository;

    public OrganizationEntity createOrganization(OrganizationEntity organization) {
        log.info("Creating new organization: {}", organization.getOrganizationName()); 
        OrganizationEntity savedOrg = organizationRepository.save(organization);
        log.info("Organization created successfully with ID: {}", savedOrg.getOrganizationId());
        return savedOrg;
    }

    public OrganizationEntity updateOrganization(int id, OrganizationEntity updatedOrganization) {
        log.info("Attempting to update organization with ID: {}", id); 
        Optional<OrganizationEntity> existingOrg = organizationRepository.findById(id);
        if (existingOrg.isPresent()) {
            OrganizationEntity org = existingOrg.get();
            org.setOrganizationName(updatedOrganization.getOrganizationName());
            org.setContactPerson(updatedOrganization.getContactPerson());
            org.setContactEmail(updatedOrganization.getContactEmail());
            OrganizationEntity savedOrg = organizationRepository.save(org);
            log.info("Organization with ID {} updated successfully.", id); 
            return savedOrg;
        } else {
            log.error("Organization update failed: Organization not found with ID: {}", id); // Added log
            throw new RuntimeException("Organization not found with ID: " + id);
        }
    }

    public void deleteOrganization(int id) {
    	log.info("Deleting Organization with ID: {}", id);
        if (organizationRepository.existsById(id)) {
            organizationRepository.deleteById(id);
            log.info("Organization deleted with ID: {}", id);
        } else {
            log.error("Organization not found with ID: {}", id);
            throw new RuntimeException("Organization not found with ID: " + id);
        }
    }

    public OrganizationEntity getOrganizationById(int id) {
        log.debug("Fetching organization details for ID: {}", id);
        return organizationRepository.findById(id)
                .orElseThrow(() -> {
                    log.error("Organization retrieval failed: Organization not found with ID: {}", id);
                    return new RuntimeException("Organization not found with ID: " + id);
                });
    }

    public List<OrganizationEntity> getAllOrganizations() {
        log.debug("Fetching all organizations."); 
        return organizationRepository.findAll();
    }
}