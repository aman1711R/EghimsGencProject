package com.genc.eghims.policy;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class PolicyService {

    private static final Logger logger = LoggerFactory.getLogger(PolicyService.class);

    @Autowired
    private PolicyRepository policyRepository;

    public PolicyEntity createPolicy(PolicyEntity policy) {
        logger.info("Creating policy: {}", policy.getPolicyName());
        PolicyEntity savedPolicy = policyRepository.save(policy);
        logger.info("Policy created with ID: {}", savedPolicy.getPolicyId());
        return savedPolicy;
    }

    public PolicyEntity updatePolicy(int id, PolicyEntity updatedPolicy) {
        logger.info("Updating policy with ID: {}", id);
        Optional<PolicyEntity> existingPolicyOpt = policyRepository.findById(id);
        if (existingPolicyOpt.isPresent()) {
            PolicyEntity existingPolicy = existingPolicyOpt.get();
            existingPolicy.setPolicyName(updatedPolicy.getPolicyName());
            existingPolicy.setCoverageAmount(updatedPolicy.getCoverageAmount());
            existingPolicy.setPremiumAmount(updatedPolicy.getPremiumAmount());
            existingPolicy.setPolicyType(updatedPolicy.getPolicyType());
            PolicyEntity updated = policyRepository.save(existingPolicy);
            logger.info("Policy updated with ID: {}", updated.getPolicyId());
            return updated;
        } else {
            logger.error("Policy not found with ID: {}", id);
            throw new RuntimeException("Policy not found with ID: " + id);
        }
    }

    public void deletePolicy(int id) {
        logger.info("Deleting policy with ID: {}", id);
        if (policyRepository.existsById(id)) {
            policyRepository.deleteById(id);
            logger.info("Policy deleted with ID: {}", id);
        } else {
            logger.error("Policy not found with ID: {}", id);
            throw new RuntimeException("Policy not found with ID: " + id);
        }
    }

    public List<PolicyEntity> getAllPolicies() {
        logger.info("Fetching all policies");
        List<PolicyEntity> policies = policyRepository.findAll();
        logger.debug("Total policies found: {}", policies.size());
        return policies;
    }

    public PolicyEntity getPolicyById(int id) {
        logger.info("Fetching policy with ID: {}", id);
        return policyRepository.findById(id)
                .orElseThrow(() -> {
                    logger.error("Policy not found with ID: {}", id);
                    return new RuntimeException("Policy not found with ID: " + id);
                });
    }
}