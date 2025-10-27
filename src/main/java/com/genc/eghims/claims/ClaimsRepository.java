package com.genc.eghims.claims; 

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository 
public interface ClaimsRepository extends JpaRepository<ClaimsEntity, Long> {
	
}