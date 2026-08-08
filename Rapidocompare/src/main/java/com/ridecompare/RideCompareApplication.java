package com.ridecompare;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class RideCompareApplication {

    public static void main(String[] args) {
        SpringApplication.run(RideCompareApplication.class, args);

        System.out.println("Application running at: http://localhost:9090");
    }
}
