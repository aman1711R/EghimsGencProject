package com.genc.eghims.enrollment;

import java.time.LocalDate;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.genc.eghims.claims.ClaimsEntity;
import com.genc.eghims.employee.EmployeeEntity;
import com.genc.eghims.policy.PolicyEntity;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotNull;

@Entity
@Table(name = "Enrollment")
public class EnrollmentEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int enrollmentId;

    @ManyToOne
    @JoinColumn(name = "employeeId")
    @NotNull(message = "Employee is required")
    private EmployeeEntity employee;

    @ManyToOne
    @JoinColumn(name = "policyId")
    @NotNull(message = "Policy is required")

    private PolicyEntity policy;

    @NotNull(message = "Enrollment date is required")
    private LocalDate enrollmentDate;

    @Enumerated(EnumType.STRING)
    @Column(length = 10)
    private EnrollmentStatus status;

    public enum EnrollmentStatus {
        ACTIVE, CANCELLED
    }

    @OneToMany(mappedBy = "enrollment", cascade = CascadeType.ALL)
    @JsonIgnore
    private List<ClaimsEntity> claims;
    
	public int getEnrollmentId() {
		return enrollmentId;
	}

	public void setEnrollmentId(int enrollmentId) {
		this.enrollmentId = enrollmentId;
	}

	public EmployeeEntity getEmployee() {
		return employee;
	}

	public void setEmployee(EmployeeEntity employee) {
		this.employee = employee;
	}

	public PolicyEntity getPolicy() {
		return policy;
	}

	public void setPolicy(PolicyEntity policy) {
		this.policy = policy;
	}

	public LocalDate getEnrollmentDate() {
		return enrollmentDate;
	}

	public void setEnrollmentDate(LocalDate enrollmentDate) {
		this.enrollmentDate = enrollmentDate;
	}

	public EnrollmentStatus getStatus() {
		return status;
	}

	public void setStatus(EnrollmentStatus status) {
		this.status = status;
	}

	@Override
	public String toString() {
		return "EnrollmentEntity [enrollmentId=" + enrollmentId + ", employee=" + employee + ", policy=" + policy
				+ ", enrollmentDate=" + enrollmentDate + ", status=" + status + "]";
	}

	public EnrollmentEntity(@NotNull(message = "Employee is required") EmployeeEntity employee,
			@NotNull(message = "Policy is required") PolicyEntity policy,
			@NotNull(message = "Enrollment date is required") LocalDate enrollmentDate, EnrollmentStatus status) {
		super();
		this.employee = employee;
		this.policy = policy;
		this.enrollmentDate = enrollmentDate;
		this.status = status;
	}

	public EnrollmentEntity() {
		super();
		// TODO Auto-generated constructor stub
	}

    
}
