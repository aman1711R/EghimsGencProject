package com.genc.eghims.employee;

import java.time.LocalDate;
import java.util.Base64;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.genc.eghims.enrollment.EnrollmentEntity;
import com.genc.eghims.organization.OrganizationEntity;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

@Entity
@Table(name = "Employee")
public class EmployeeEntity {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private int employeeId;

	@NotBlank(message = "Name is required")
	private String name;

	@Email(message = "Invalid email format")
	private String email;

	@Pattern(regexp = "\\d{10}", message = "Phone must be 10 digits")
	private String phone;

	@NotBlank(message = "Address is required")
	private String address;

	@NotBlank(message = "Designation is required")
	private String designation;

	@ManyToOne
	@JoinColumn(name = "organizationId")
	private OrganizationEntity organization;

	@NotNull(message = "Date of birth is required")
	@Past(message = "Date of birth must be in the past")
	private LocalDate dob;

	@NotBlank(message = "Password is required")
	@Size(min = 16, message = "Password must be at least 10 characters long")
	private String password;
	
	@OneToMany(mappedBy = "employee", cascade = CascadeType.ALL)
	@JsonIgnore
    private List<EnrollmentEntity> enrollments;

	@Transient
	private String confirmPassword;
	
	

	public EmployeeEntity() {
		super();
		// TODO Auto-generated constructor stub
	}

	public EmployeeEntity(@NotBlank(message = "Name is required") String name,
			@Email(message = "Invalid email format") String email,
			@Pattern(regexp = "\\d{10}", message = "Phone must be 10 digits") String phone,
			@NotBlank(message = "Address is required") String address,
			@NotBlank(message = "Designation is required") String designation, OrganizationEntity organization,
			@NotNull(message = "Date of birth is required") @Past(message = "Date of birth must be in the past") LocalDate dob,
			@NotBlank(message = "Password is required") @Size(min = 16, message = "Password must be at least 10 characters long") String password,
			List<EnrollmentEntity> enrollments,
			@NotBlank(message = "Password is required") @Size(min = 16, message = "Password must be at least 10 characters long") String confirmPassword) {
		super();
		this.name = name;
		this.email = email;
		this.phone = phone;
		this.address = address;
		this.designation = designation;
		this.organization = organization;
		this.dob = dob;
		this.password = password;
		this.enrollments = enrollments;
		this.confirmPassword = confirmPassword;
	}

	public int getEmployeeId() {
		return employeeId;
	}

	public void setEmployeeId(int employeeId) {
		this.employeeId = employeeId;
	}

	public String getName() {
		return name;
	}

	public void setName(String name) {
		this.name = name;
	}

	public String getEmail() {
		return email;
	}

	public void setEmail(String email) {
		this.email = email;
	}

	public String getPhone() {
		return phone;
	}

	public void setPhone(String phone) {
		this.phone = phone;
	}

	public String getAddress() {
		return address;
	}

	public void setAddress(String address) {
		this.address = address;
	}

	public String getDesignation() {
		return designation;
	}

	public void setDesignation(String designation) {
		this.designation = designation;
	}

	public OrganizationEntity getOrganization() {
		return organization;
	}

	public void setOrganization(OrganizationEntity organization) {
		this.organization = organization;
	}

	public LocalDate getDob() {
		return dob;
	}

	public void setDob(LocalDate dob) {
		this.dob = dob;
	}

	public String getPassword() {
		return password;
	}
	
	public void setPassword(String encryptedPassword) {
		this.password = Base64.getEncoder().encodeToString(encryptedPassword.getBytes());
	}

	public List<EnrollmentEntity> getEnrollments() {
		return enrollments;
	}

	public void setEnrollments(List<EnrollmentEntity> enrollments) {
		this.enrollments = enrollments;
	}

	public String getConfirmPassword() {
		return confirmPassword;
	}

	public void setConfirmPassword(String confirmPassword) {
		this.confirmPassword = confirmPassword;
	}
	

	@Override
	public String toString() {
		return "EmployeeEntity [employeeId=" + employeeId + ", name=" + name + ", email=" + email + ", phone=" + phone
				+ ", address=" + address + ", designation=" + designation + ", organization=" + organization + ", dob="
				+ dob + ", password=" + password + ", enrollments=" + enrollments + ", confirmPassword="
				+ confirmPassword + "]";
	}
	
	
}