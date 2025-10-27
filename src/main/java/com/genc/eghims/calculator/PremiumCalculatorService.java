package com.genc.eghims.calculator;

import java.time.LocalDate;
import java.time.Period;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import com.genc.eghims.enrollment.EnrollmentEntity;

@Service
public class PremiumCalculatorService {

    private static final Logger logger = LoggerFactory.getLogger(PremiumCalculatorService.class);

    public double calculatePremium(EnrollmentEntity enrollment) {
        double baseAmount = enrollment.getPolicy().getPremiumAmount();
        LocalDate dob = enrollment.getEmployee().getDob();
        String policyType = enrollment.getPolicy().getPolicyType().name();

        logger.info("Calculating premium for policy type: {}, base amount: {}, DOB: {}", policyType, baseAmount, dob);

        int age = Period.between(dob, LocalDate.now()).getYears();
        double premium = 0;

        logger.debug("Calculated age: {}", age);

        if (age >= 50) {
            premium = (baseAmount * 1.5 )+ 1000;
            logger.debug("Age >= 50, premium calculation: ({} * 1.5) + 1000 = {}", baseAmount, premium);
        } else if ((age >= 30) && (age < 50)) {
            premium = (baseAmount * 0.9) + 750;
            logger.debug("30 <= Age < 50, premium calculation: ({} * 0.9) + 750 = {}", baseAmount, premium);
        } else {
            premium = (baseAmount * 0.5) + 500;
            logger.debug("Age < 30, premium calculation: ({} * 0.5) + 500 = {}", baseAmount, premium);
        }

        if (policyType.equals("FAMILY")) {
            premium += 2000;
            logger.debug("Policy type FAMILY, adding 2000 to premium. New premium: {}", premium);
        } else {
            premium += 750;
            logger.debug("Policy type INDIVIDUAL, adding 750 to premium. New premium: {}", premium);
        }

        logger.info("Final calculated premium: {}", premium);
        return premium;
    }
}