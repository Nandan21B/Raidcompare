package com.ridecompare.services;

import org.springframework.stereotype.Service;
import java.util.Map;
import java.util.HashMap;
import java.util.List;
import java.util.ArrayList;

@Service
public class FareCalculationService {

    // Uber Fare = 50 + (distance_in_km * 12)
    // Ola Fare = 40 + (distance_in_km * 10)
    // Rapido Fare = 30 + (distance_in_km * 8)

    public List<Map<String, Object>> calculateFares(double distanceInKm, String durationText, String source, String destination) {
        List<Map<String, Object>> fares = new ArrayList<>();

        // Realistic pricing formulas based on distance (approximate to real-world rates)
        // Bike: base ~25 + dist * ~7
        // Auto: base ~35 + dist * ~12
        // Cab: base ~50 + dist * ~16

        // Rapido
        double rapidoBike = 25 + (distanceInKm * 7.0);
        double rapidoAuto = 35 + (distanceInKm * 12.0);
        double rapidoCab = 50 + (distanceInKm * 16.0);

        // Ola
        double olaBike = 22 + (distanceInKm * 7.5);
        double olaAuto = 32 + (distanceInKm * 13.0);
        double olaCab = 55 + (distanceInKm * 17.0);

        // Uber
        double uberBike = 20 + (distanceInKm * 8.0);
        double uberAuto = 38 + (distanceInKm * 12.5);
        double uberCab = 60 + (distanceInKm * 18.0);

        fares.add(createFareMap("Uber", "Bike", uberBike, "bi-bicycle", durationText, distanceInKm, isAvailable("Uber", "Bike", distanceInKm, source, destination)));
        fares.add(createFareMap("Uber", "Auto", uberAuto, "bi-car-front", durationText, distanceInKm, isAvailable("Uber", "Auto", distanceInKm, source, destination)));
        fares.add(createFareMap("Uber", "Cab", uberCab, "bi-car-front-fill", durationText, distanceInKm, isAvailable("Uber", "Cab", distanceInKm, source, destination)));

        fares.add(createFareMap("Ola", "Bike", olaBike, "bi-bicycle", durationText, distanceInKm, isAvailable("Ola", "Bike", distanceInKm, source, destination)));
        fares.add(createFareMap("Ola", "Auto", olaAuto, "bi-car-front", durationText, distanceInKm, isAvailable("Ola", "Auto", distanceInKm, source, destination)));
        fares.add(createFareMap("Ola", "Cab", olaCab, "bi-car-front-fill", durationText, distanceInKm, isAvailable("Ola", "Cab", distanceInKm, source, destination)));

        fares.add(createFareMap("Rapido", "Bike", rapidoBike, "bi-bicycle", durationText, distanceInKm, isAvailable("Rapido", "Bike", distanceInKm, source, destination)));
        fares.add(createFareMap("Rapido", "Auto", rapidoAuto, "bi-car-front", durationText, distanceInKm, isAvailable("Rapido", "Auto", distanceInKm, source, destination)));
        fares.add(createFareMap("Rapido", "Cab", rapidoCab, "bi-car-front-fill", durationText, distanceInKm, isAvailable("Rapido", "Cab", distanceInKm, source, destination)));

        // Sort by fare price
        fares.sort((f1, f2) -> Double.compare(((Number) f1.get("fare")).doubleValue(), ((Number) f2.get("fare")).doubleValue()));

        // Mark cheapest among available
        double minFare = Double.MAX_VALUE;
        for (Map<String, Object> fare : fares) {
            if ((boolean) fare.get("available")) {
                double f = ((Number) fare.get("fare")).doubleValue();
                if (f < minFare) {
                    minFare = f;
                }
            }
        }

        for (Map<String, Object> fare : fares) {
            if ((boolean) fare.get("available") && ((Number) fare.get("fare")).doubleValue() == minFare && minFare != Double.MAX_VALUE) {
                fare.put("isCheapest", true);
            } else {
                fare.put("isCheapest", false);
            }
        }

        return fares;
    }

    private boolean isAvailable(String provider, String type, double distanceInKm, String source, String destination) {
        String s = source.toLowerCase();
        String d = destination.toLowerCase();
        
        // Generic unavailable remote areas
        if (s.contains("village") || d.contains("village") || s.contains("andaman") || d.contains("andaman") || s.contains("lakshadweep") || d.contains("lakshadweep")) {
            return false;
        }

        if (provider.equals("Rapido") && type.equals("Cab") && (s.contains("mumbai") || d.contains("mumbai"))) {
            return false; // specific constraint
        }

        // Bikes and Autos usually don't travel intercity (> 60km)
        if ((type.equals("Bike") || type.equals("Auto")) && distanceInKm > 60) {
            return false;
        }

        // Cabs outstation limit around 1500km
        if (type.equals("Cab") && distanceInKm > 1500) {
            return false;
        }
        
        return true;
    }

    private Map<String, Object> createFareMap(String provider, String type, double fare, String icon, String durationText, double distanceInKm, boolean available) {
        Map<String, Object> map = new HashMap<>();
        map.put("provider", provider);
        map.put("type", type);
        map.put("fare", Math.round(fare)); // Round to nearest integer for realistic view
        map.put("iconClass", icon);
        map.put("eta", durationText);
        map.put("distance", Math.round(distanceInKm * 10.0) / 10.0 + " km");
        map.put("available", available);
        return map;
    }
}
