package com.genc.eghims.policy;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.genc.eghims.enrollment.EnrollmentEntity;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

@Entity
@Table(name = "Policy")
public class PolicyEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int policyId;

    @NotBlank(message = "Policy name is required")
    @Column(length = 100)
    private String policyName;

    @NotNull(message = "Coverage amount is required")
    @DecimalMin(value = "0.0", inclusive = false, message = "Coverage amount must be greater than 0")
    private double coverageAmount;

    @NotNull(message = "Premium amount is required")
    @DecimalMin(value = "0.0", inclusive = false, message = "Premium amount must be greater than 0")
    private double premiumAmount;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private PolicyType policyType;

    public enum PolicyType {
        INDIVIDUAL,
        FAMILY
    }

    @OneToMany(mappedBy = "policy", cascade = CascadeType.ALL)
    @JsonIgnore
    private List<EnrollmentEntity> enrollments;

	public int getPolicyId() {
		return policyId;
	}

	public void setPolicyId(int policyId) {
		this.policyId = policyId;
	}

	public String getPolicyName() {
		return policyName;
	}

	public void setPolicyName(String policyName) {
		this.policyName = policyName;
	}

	public double getCoverageAmount() {
		return coverageAmount;
	}

	public void setCoverageAmount(double coverageAmount) {
		this.coverageAmount = coverageAmount;
	}

	public double getPremiumAmount() {
		return premiumAmount;
	}

	public void setPremiumAmount(double premiumAmount) {
		this.premiumAmount = premiumAmount;
	}

	public PolicyType getPolicyType() {
		return policyType;
	}

	public void setPolicyType(PolicyType policyType) {
		this.policyType = policyType;
	}

	@Override
	public String toString() {
		return "PolicyEntity [policyId=" + policyId + ", policyName=" + policyName + ", coverageAmount="
				+ coverageAmount + ", premiumAmount=" + premiumAmount + ", policyType=" + policyType + "]";
	}

	public PolicyEntity() {
		super();
		// TODO Auto-generated constructor stub
	}

	public PolicyEntity(@NotBlank(message = "Policy name is required") String policyName,
			@NotNull(message = "Coverage amount is required") @DecimalMin(value = "0.0", inclusive = false, message = "Coverage amount must be greater than 0") double coverageAmount,
			@NotNull(message = "Premium amount is required") @DecimalMin(value = "0.0", inclusive = false, message = "Premium amount must be greater than 0")double premiumAmount,
			PolicyType policyType) {
		super();
		this.policyName = policyName;
		this.coverageAmount = coverageAmount;
		this.premiumAmount = premiumAmount;
		this.policyType = policyType;
	}

    
}