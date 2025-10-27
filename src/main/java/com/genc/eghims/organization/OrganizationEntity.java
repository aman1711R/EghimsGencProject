package com.genc.eghims.organization;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.genc.eghims.employee.EmployeeEntity;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@Entity
@Table(name = "Organization")
public class OrganizationEntity {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private int organizationId;

	@NotBlank(message = "Organization name is required")
	@Size(max = 100, message = "Organization name must be less than 100 characters")
	private String organizationName;

	@NotBlank(message = "Contact person is required")
	@Size(max = 50, message = "Contact person name must be less than 50 characters")
	private String contactPerson;

	@NotBlank(message = "Contact email is required")
	@Email(message = "Invalid email format")
	private String contactEmail;

	@OneToMany(mappedBy = "organization", cascade = CascadeType.ALL)
	@JsonIgnore
	private List<EmployeeEntity> employees;

	public OrganizationEntity() {
		super();
		// TODO Auto-generated constructor stub
	}

	public OrganizationEntity(
			@NotBlank(message = "Organization name is required") @Size(max = 100, message = "Organization name must be less than 100 characters") String organizationName,
			@NotBlank(message = "Contact person is required") @Size(max = 50, message = "Contact person name must be less than 50 characters") String contactPerson,
			@NotBlank(message = "Contact email is required") @Email(message = "Invalid email format") String contactEmail,
			List<EmployeeEntity> employees) {
		super();
		this.organizationName = organizationName;
		this.contactPerson = contactPerson;
		this.contactEmail = contactEmail;
		this.employees = employees;
	}

	public Integer getOrganizationId() {
		return organizationId;
	}

	public void setOrganizationId(Integer organizationId) {
		this.organizationId = organizationId;
	}

	public String getOrganizationName() {
		return organizationName;
	}

	public void setOrganizationName(String organizationName) {
		this.organizationName = organizationName;
	}

	public String getContactPerson() {
		return contactPerson;
	}

	public void setContactPerson(String contactPerson) {
		this.contactPerson = contactPerson;
	}

	public String getContactEmail() {
		return contactEmail;
	}

	public void setContactEmail(String contactEmail) {
		this.contactEmail = contactEmail;
	}

	@Override
	public String toString() {
		return "Organization [organizationId=" + organizationId + ", organizationName=" + organizationName
				+ ", contactPerson=" + contactPerson + ", contactEmail=" + contactEmail + "]";
	}

}
