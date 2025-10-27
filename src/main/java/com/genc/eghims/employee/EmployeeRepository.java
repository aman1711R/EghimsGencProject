package com.genc.eghims.employee; 

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository 
public interface EmployeeRepository extends JpaRepository<EmployeeEntity, Integer> {

   
    public Optional<EmployeeEntity> findByEmail(String email);

    
    boolean existsByEmail(String email);
}
