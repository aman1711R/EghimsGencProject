package com.genc.eghims.claims;

import java.time.LocalDate;

import com.genc.eghims.enrollment.EnrollmentEntity;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

@Entity
@Table(name = "Claims")
public class ClaimsEntity {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long claimId;

	@ManyToOne
	@JoinColumn(name = "enrollmentId")
	@NotNull(message = "Enrollment is required")
	private EnrollmentEntity enrollment;

	@NotNull(message = "Claim amount is required")
	@DecimalMin(value = "0.0", inclusive = false, message = "Claim amount must be greater than 0")
	private Double claimAmount;

	@NotBlank(message = "Claim reason is required")
	private String claimReason;

	@NotNull(message = "Claim date is required")
	private LocalDate claimDate;

	public enum ClaimStatus {
		SUBMITTED, APPROVED, REJECTED
	}

	@Enumerated(EnumType.STRING)
	private ClaimStatus claimStatus = ClaimStatus.SUBMITTED;

	public Long getClaimId() {
		return claimId;
	}

	public void setClaimId(Long claimId) {
		this.claimId = claimId;
	}

	public EnrollmentEntity getEnrollment() {
		return enrollment;
	}

	public void setEnrollment(EnrollmentEntity enrollment) {
		this.enrollment = enrollment;
	}

	public Double getClaimAmount() {
		return claimAmount;
	}

	public void setClaimAmount(Double claimAmount) {
		this.claimAmount = claimAmount;
	}

	public String getClaimReason() {
		return claimReason;
	}

	public void setClaimReason(String claimReason) {
		this.claimReason = claimReason;
	}

	public LocalDate getClaimDate() {
		return claimDate;
	}

	public void setClaimDate(LocalDate claimDate) {
		this.claimDate = claimDate;
	}

	public ClaimStatus getClaimStatus() {
		return claimStatus;
	}

	public void setClaimStatus(ClaimStatus claimStatus) {
		this.claimStatus = claimStatus;
	}

	public ClaimsEntity() {
		super();
		// TODO Auto-generated constructor stub
	}

	public ClaimsEntity(@NotNull(message = "Enrollment is required") EnrollmentEntity enrollment,
			@NotNull(message = "Claim amount is required") @DecimalMin(value = "0.0", inclusive = false, message = "Claim amount must be greater than 0") Double claimAmount,
			@NotBlank(message = "Claim reason is required") String claimReason,
			@NotNull(message = "Claim date is required") LocalDate claimDate, ClaimStatus claimStatus) {
		super();
		this.enrollment = enrollment;
		this.claimAmount = claimAmount;
		this.claimReason = claimReason;
		this.claimDate = claimDate;
		this.claimStatus = claimStatus;
	}

	@Override
	public String toString() {
		return "ClaimsEntity [claimId=" + claimId + ", enrollment=" + enrollment + ", claimAmount=" + claimAmount
				+ ", claimReason=" + claimReason + ", claimDate=" + claimDate + ", claimStatus=" + claimStatus + "]";
	}

}