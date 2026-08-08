package com.ridecompare.controllers;

import com.ridecompare.models.SearchHistory;
import com.ridecompare.repositories.SearchHistoryRepository;
import com.ridecompare.services.FareCalculationService;
import com.ridecompare.services.GoogleMapsService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class RideApiController {

    @Autowired
    private GoogleMapsService googleMapsService;

    @Autowired
    private FareCalculationService fareCalculationService;

    @Autowired
    private SearchHistoryRepository searchHistoryRepository;

    @PostMapping("/compareRides")
    public ResponseEntity<?> compareRides(@RequestBody Map<String, String> request) {
        String source = request.get("source");
        String destination = request.get("destination");

        if (source == null || source.isEmpty() || destination == null || destination.isEmpty()) {
            return ResponseEntity.badRequest().body("Source and destination are required.");
        }

        // 1. Get distance and duration from Google Maps
        Map<String, Object> distanceData = googleMapsService.getDistanceAndDuration(source, destination);
        
        Number distanceValueNum = (Number) distanceData.get("distanceValue"); // in meters
        if (distanceValueNum == null || distanceValueNum.intValue() == 0) {
            return ResponseEntity.badRequest().body("Could not calculate distance between the locations.");
        }
        
        double distanceInKm = distanceValueNum.doubleValue() / 1000.0;
        String durationText = (String) distanceData.get("durationText");

        // 2. Calculate fares
        List<Map<String, Object>> fares = fareCalculationService.calculateFares(distanceInKm, durationText, source, destination);

        // 3. Find cheapest provider
        String cheapestProvider = "";
        for (Map<String, Object> fare : fares) {
            if (fare.containsKey("isCheapest") && (Boolean) fare.get("isCheapest")) {
                cheapestProvider = (String) fare.get("provider");
                break;
            }
        }

        // 4. Save to history
        SearchHistory history = new SearchHistory();
        history.setSource(source);
        history.setDestination(destination);
        history.setDistance(Math.round(distanceInKm * 100.0) / 100.0);
        history.setCheapestProvider(cheapestProvider);
        searchHistoryRepository.save(history);

        // 5. Return response
        Map<String, Object> response = new HashMap<>();
        response.put("distance", distanceData.get("distanceText"));
        response.put("duration", durationText);
        response.put("fares", fares);

        return ResponseEntity.ok(response);
    }

    @GetMapping("/history")
    public ResponseEntity<List<SearchHistory>> getHistory() {
        return ResponseEntity.ok(searchHistoryRepository.findTop10ByOrderByCreatedAtDesc());
    }
}
