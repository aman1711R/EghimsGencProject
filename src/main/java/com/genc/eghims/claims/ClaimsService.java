package com.genc.eghims.claims;

import java.util.List;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

// Import the SLF4J Logger classes
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Service
public class ClaimsService {

    private static final Logger log = LoggerFactory.getLogger(ClaimsService.class);

    @Autowired
    private ClaimsRepository claimRepository;

    public ClaimsEntity submitClaim(ClaimsEntity claim) {
        log.info("Attempting to submit new claim with ID: {}", claim.getClaimId()); 
        claim.setClaimStatus(ClaimsEntity.ClaimStatus.SUBMITTED);
        ClaimsEntity savedClaim = claimRepository.save(claim);
        log.info("Claim submitted successfully with ID: {}", savedClaim.getClaimId());
        return savedClaim;
    }

    public Optional<ClaimsEntity> getClaimDetails(Long claimId) {
        log.debug("Fetching claim details for ID: {}", claimId); 
        return claimRepository.findById(claimId);
    }

    public ClaimsEntity updateClaimStatus(Long claimId, ClaimsEntity.ClaimStatus status) {
        log.info("Attempting to update status for claim ID {} to {}", claimId, status); 

        ClaimsEntity claim = claimRepository.findById(claimId)
                .orElseThrow(() -> {
                    log.error("Claim not found for ID: {}", claimId); 
                    return new RuntimeException("Claim not found");
                });

        claim.setClaimStatus(status);
        ClaimsEntity updatedClaim = claimRepository.save(claim);
        log.info("Status for claim ID {} successfully updated to {}", claimId, status); 
        return updatedClaim;
    }

    public List<ClaimsEntity> listAllClaims() {
        log.debug("Fetching all claims."); 
        return claimRepository.findAll();
    }
}