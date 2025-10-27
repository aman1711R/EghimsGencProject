package com.genc.eghims.enrollment;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
@Repository
public interface EnrollmentRepository extends JpaRepository<EnrollmentEntity, Integer> {

	public List<EnrollmentEntity> findByEmployeeEmployeeId(int employeeId);

}
