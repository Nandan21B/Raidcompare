document.addEventListener('DOMContentLoaded', () => {
    
    // Elements
    const compareForm = document.getElementById('compareForm');
    const sourceInput = document.getElementById('source');
    const destinationInput = document.getElementById('destination');
    const swapBtn = document.getElementById('swapBtn');
    const darkModeToggle = document.getElementById('darkModeToggle');
    const resultsSection = document.getElementById('resultsSection');
    const loader = document.getElementById('loader');
    const cardsContainer = document.getElementById('cardsContainer');
    const resultDistance = document.getElementById('resultDistance');
    const resultDuration = document.getElementById('resultDuration');
    const historyTableBody = document.getElementById('historyTableBody');

    // Init Theme
    initTheme();
    
    // Load History
    loadHistory();

    // Controlled input value sync (React-like state binding)
    sourceInput.addEventListener('input', (e) => {
        pickupInput = e.target.value;
        pickupLocation = {
            lat: pickupLocation ? pickupLocation.lat : null,
            lng: pickupLocation ? pickupLocation.lng : null,
            address: pickupInput
        };
    });

    destinationInput.addEventListener('input', (e) => {
        dropInput = e.target.value;
        dropLocation = {
            lat: dropLocation ? dropLocation.lat : null,
            lng: dropLocation ? dropLocation.lng : null,
            address: dropInput
        };
    });

    // Dark Mode Toggle
    darkModeToggle.addEventListener('click', () => {
        const currentTheme = document.body.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.body.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        updateThemeIcon(newTheme);
        updateMapTheme(newTheme);
    });

    // Swap Locations
    swapBtn.addEventListener('click', () => {
        const tempVal = sourceInput.value;
        sourceInput.value = destinationInput.value;
        destinationInput.value = tempVal;

        // Swap controlled input state strings
        const tempInp = pickupInput;
        pickupInput = dropInput;
        dropInput = tempInp;

        // Swap state objects
        const tempLoc = pickupLocation ? { ...pickupLocation } : null;
        pickupLocation = dropLocation ? { ...dropLocation } : null;
        dropLocation = tempLoc;

        // Swap map markers if map and markers are initialized
        if (map && sourceMarker && destMarker) {
            const sourcePos = sourceMarker.getPosition();
            const destPos = destMarker.getPosition();
            
            sourceMarker.setPosition(destPos);
            destMarker.setPosition(sourcePos);
            
            // Redraw route line
            drawRouteLine();
            
            // Fit bounds
            const bounds = new google.maps.LatLngBounds();
            bounds.extend(sourcePos);
            bounds.extend(destPos);
            map.fitBounds(bounds);
        }
    });

    // Handle Form Submit
    compareForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        // Update states to match values in inputs
        pickupInput = sourceInput.value.trim();
        dropInput = destinationInput.value.trim();

        if (pickupLocation) {
            pickupLocation = { ...pickupLocation, address: pickupInput };
        } else {
            pickupLocation = { lat: null, lng: null, address: pickupInput };
        }

        if (dropLocation) {
            dropLocation = { ...dropLocation, address: dropInput };
        } else {
            dropLocation = { lat: null, lng: null, address: dropInput };
        }

        // Compare button validation logic: Check coordinates directly
        if (!pickupLocation || !pickupLocation.lat || !pickupLocation.lng) {
            alert("Please select pickup location from map");
            return;
        }

        if (!dropLocation || !dropLocation.lat || !dropLocation.lng) {
            alert("Please select drop location from map");
            return;
        }

        // Show UI states
        resultsSection.classList.remove('d-none');
        cardsContainer.innerHTML = '';
        loader.classList.remove('d-none');
        resultsSection.scrollIntoView({ behavior: 'smooth' });

        try {
            const response = await fetch('/api/compareRides', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ 
                    source: pickupInput, 
                    destination: dropInput,
                    sourceLat: pickupLocation.lat,
                    sourceLng: pickupLocation.lng,
                    destLat: dropLocation.lat,
                    destLng: dropLocation.lng
                }),
            });

            if (!response.ok) {
                throw new Error('Failed to fetch data');
            }

            const data = await response.json();
            
            // Update UI
            resultDistance.innerHTML = `<i class="bi bi-rulers"></i> ${data.distance}`;
            resultDuration.innerHTML = `<i class="bi bi-clock"></i> ${data.duration}`;
            
            renderCards(data.fares);
            loadHistory(); // Refresh history

        } catch (error) {
            console.error('Error:', error);
            cardsContainer.innerHTML = `
                <div class="col-12 text-center text-danger">
                    <p><i class="bi bi-exclamation-triangle fs-1"></i></p>
                    <p>Failed to calculate fares. Please try again later.</p>
                </div>
            `;
        } finally {
            loader.classList.add('d-none');
        }
    });

    function renderCards(fares) {
        cardsContainer.innerHTML = '';
        
        fares.forEach(fare => {
            const isCheapest = fare.isCheapest;
            const cardClass = isCheapest ? 'cheapest-card' : '';
            const badgeHtml = isCheapest ? `<div class="cheapest-badge">Best</div>` : '';
            
            const providerClass = `${fare.provider.toLowerCase()}-icon`;
            
            let iconHtml = '';
            if (fare.type === 'Bike') {
                iconHtml = `<span class="material-symbols-outlined" style="font-size: 40px; display: block; margin: 0 auto;">two_wheeler</span>`;
            } else if (fare.type === 'Auto') {
                iconHtml = `<span class="material-symbols-outlined" style="font-size: 40px; display: block; margin: 0 auto;">electric_rickshaw</span>`;
            } else {
                iconHtml = `<span class="material-symbols-outlined" style="font-size: 40px; display: block; margin: 0 auto;">local_taxi</span>`;
            }

            let cardContent = '';

            if (fare.available) {
                cardContent = `
                        ${badgeHtml}
                        <div class="d-flex justify-content-between align-items-start mb-4">
                            <div class="provider-icon ${providerClass}">
                                ${iconHtml}
                            </div>
                            <div class="text-end">
                                <h3 class="fw-bold mb-0 text-primary">₹${fare.fare}</h3>
                                <span class="badge bg-secondary">${fare.type}</span>
                            </div>
                        </div>
                        
                        <h4 class="fw-bold mb-3">${fare.provider} ${fare.type}</h4>
                        
                        <div class="d-flex justify-content-between text-muted mb-2">
                            <span><i class="bi bi-clock me-1"></i> ETA</span>
                            <span class="fw-medium">${fare.eta}</span>
                        </div>
                        <div class="d-flex justify-content-between text-muted mt-auto">
                            <span><i class="bi bi-signpost me-1"></i> Distance</span>
                            <span class="fw-medium">${fare.distance}</span>
                        </div>
                `;
            } else {
                cardContent = `
                        <div class="d-flex justify-content-between align-items-start mb-4">
                            <div class="provider-icon ${providerClass}" style="opacity: 0.5;">
                                ${iconHtml}
                            </div>
                            <div class="text-end">
                                <h3 class="fw-bold mb-0 text-muted">N/A</h3>
                                <span class="badge bg-secondary opacity-50">${fare.type}</span>
                            </div>
                        </div>
                        
                        <h4 class="fw-bold mb-3 text-muted">${fare.provider} ${fare.type}</h4>
                        
                        <div class="text-center text-muted mt-2 mb-4 flex-grow-1 d-flex flex-column justify-content-center">
                            <i class="bi bi-geo-alt-fill text-danger fs-3 mb-2"></i>
                            <p class="mb-0 small">Not available in this location</p>
                        </div>
                `;
            }

            const card = `
                <div class="col-md-4 mb-4 section-transition">
                    <div class="ride-card p-4 d-flex flex-column ${cardClass}">
                        ${cardContent}
                    </div>
                </div>
            `;
            cardsContainer.insertAdjacentHTML('beforeend', card);
        });
    }

    async function loadHistory() {
        try {
            const response = await fetch('/api/history');
            if (response.ok) {
                const history = await response.json();
                historyTableBody.innerHTML = '';
                
                if (history.length === 0) {
                    historyTableBody.innerHTML = `<tr><td colspan="5" class="text-center text-muted">No recent searches</td></tr>`;
                    return;
                }

                history.forEach(item => {
                    const date = new Date(item.createdAt).toLocaleString([], {month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit'});
                    const row = `
                        <tr>
                            <td class="fw-medium">${item.source}</td>
                            <td class="fw-medium">${item.destination}</td>
                            <td>${item.distance} km</td>
                            <td>
                                <span class="badge ${getProviderBadgeColor(item.cheapestProvider)} rounded-pill px-3">
                                    ${item.cheapestProvider}
                                </span>
                            </td>
                            <td class="text-muted small">${date}</td>
                        </tr>
                    `;
                    historyTableBody.insertAdjacentHTML('beforeend', row);
                });
            }
        } catch (error) {
            console.error('Failed to load history', error);
        }
    }

    function getProviderBadgeColor(provider) {
        if (!provider) return 'bg-secondary';
        const p = provider.toLowerCase();
        if (p === 'uber') return 'bg-dark';
        if (p === 'ola') return 'bg-warning text-dark';
        if (p === 'rapido') return 'bg-warning text-dark';
        return 'bg-primary';
    }

    function initTheme() {
        const savedTheme = localStorage.getItem('theme') || 'light';
        document.body.setAttribute('data-theme', savedTheme);
        updateThemeIcon(savedTheme);
    }

    function updateThemeIcon(theme) {
        const icon = darkModeToggle.querySelector('i');
        if (theme === 'dark') {
            icon.classList.remove('bi-moon-fill');
            icon.classList.add('bi-sun-fill');
            darkModeToggle.classList.remove('btn-outline-secondary');
            darkModeToggle.classList.add('btn-outline-light');
        } else {
            icon.classList.remove('bi-sun-fill');
            icon.classList.add('bi-moon-fill');
            darkModeToggle.classList.remove('btn-outline-light');
            darkModeToggle.classList.add('btn-outline-secondary');
        }
    }
});

// Google Maps Logic
let map, sourceMarker, destMarker, geocoder, routeLine;
let sourceInfoWindow, destInfoWindow;
let pickupLocation = null;
let dropLocation = null;
let pickupInput = "";
let dropInput = "";

window.initMapAsync = function() {
    const defaultCenter = { lat: 12.9716, lng: 77.5946 }; // Bengaluru
    
    // Check if google maps is loaded
    if (typeof google === 'undefined' || typeof google.maps === 'undefined') {
        console.error("Google Maps is not loaded.");
        return;
    }

    map = new google.maps.Map(document.getElementById("map"), {
        center: defaultCenter,
        zoom: 12,
        mapTypeControl: false,
        streetViewControl: false,
        styles: document.body.getAttribute('data-theme') === 'dark' ? getDarkMapStyle() : []
    });
    
    geocoder = new google.maps.Geocoder();
    
    // Create markers with distinct labels/icons
    sourceMarker = new google.maps.Marker({
        position: { lat: 12.9716, lng: 77.5946 }, // Default Bengaluru
        map: map,
        draggable: true,
        icon: 'http://maps.google.com/mapfiles/ms/icons/green-dot.png',
        title: 'Pickup Location'
    });

    destMarker = new google.maps.Marker({
        position: { lat: 12.9352, lng: 77.6245 }, // Koramangala
        map: map,
        draggable: true,
        icon: 'http://maps.google.com/mapfiles/ms/icons/red-dot.png',
        title: 'Drop Location'
    });

    // Initialize pickup and drop states on startup
    pickupLocation = {
        lat: sourceMarker.getPosition().lat(),
        lng: sourceMarker.getPosition().lng(),
        address: ""
    };
    dropLocation = {
        lat: destMarker.getPosition().lat(),
        lng: destMarker.getPosition().lng(),
        address: ""
    };

    // Create InfoWindows for Pickup and Drop (permanent visual showcase)
    sourceInfoWindow = new google.maps.InfoWindow({
        content: '<div style="color:#10b981; font-weight:700; font-family:\'Inter\',sans-serif; font-size:11px; padding:1px 2px; text-transform:uppercase;">Pickup</div>',
        disableAutoPan: true
    });
    sourceInfoWindow.open(map, sourceMarker);

    destInfoWindow = new google.maps.InfoWindow({
        content: '<div style="color:#f72585; font-weight:700; font-family:\'Inter\',sans-serif; font-size:11px; padding:1px 2px; text-transform:uppercase;">Drop</div>',
        disableAutoPan: true
    });
    destInfoWindow.open(map, destMarker);

    // Pre-fill inputs with default locations
    reverseGeocode(sourceMarker.getPosition(), 'source');
    reverseGeocode(destMarker.getPosition(), 'destination');

    // Draw initial polyline route
    drawRouteLine();

    // Drag listeners
    sourceMarker.addListener('drag', () => {
        const lat = sourceMarker.getPosition().lat();
        const lng = sourceMarker.getPosition().lng();
        pickupLocation = {
            lat: lat,
            lng: lng,
            address: pickupLocation ? pickupLocation.address : ""
        };
        pickupInput = pickupLocation.address || `${lat}, ${lng}`;
        sourceInput.value = pickupInput;
        drawRouteLine();
    });
    sourceMarker.addListener('dragend', () => {
        const lat = sourceMarker.getPosition().lat();
        const lng = sourceMarker.getPosition().lng();
        pickupLocation = {
            lat: lat,
            lng: lng,
            address: pickupLocation ? pickupLocation.address : ""
        };
        pickupInput = pickupLocation.address || `${lat}, ${lng}`;
        sourceInput.value = pickupInput;
        reverseGeocode(sourceMarker.getPosition(), 'source');
        drawRouteLine();
    });

    destMarker.addListener('drag', () => {
        const lat = destMarker.getPosition().lat();
        const lng = destMarker.getPosition().lng();
        dropLocation = {
            lat: lat,
            lng: lng,
            address: dropLocation ? dropLocation.address : ""
        };
        dropInput = dropLocation.address || `${lat}, ${lng}`;
        destinationInput.value = dropInput;
        drawRouteLine();
    });
    destMarker.addListener('dragend', () => {
        const lat = destMarker.getPosition().lat();
        const lng = destMarker.getPosition().lng();
        dropLocation = {
            lat: lat,
            lng: lng,
            address: dropLocation ? dropLocation.address : ""
        };
        dropInput = dropLocation.address || `${lat}, ${lng}`;
        destinationInput.value = dropInput;
        reverseGeocode(destMarker.getPosition(), 'destination');
        drawRouteLine();
    });

    // Allow clicking on map to select locations
    let isSelectingSource = true;
    map.addListener('click', (e) => {
        const lat = e.latLng.lat();
        const lng = e.latLng.lng();
        
        if (isSelectingSource) {
            sourceMarker.setPosition(e.latLng);
            pickupLocation = {
                lat: lat,
                lng: lng,
                address: pickupLocation ? pickupLocation.address : ""
            };
            reverseGeocode(e.latLng, 'source');
            isSelectingSource = false;
        } else {
            destMarker.setPosition(e.latLng);
            dropLocation = {
                lat: lat,
                lng: lng,
                address: dropLocation ? dropLocation.address : ""
            };
            reverseGeocode(e.latLng, 'destination');
            isSelectingSource = true;
            
            const bounds = new google.maps.LatLngBounds();
            bounds.extend(sourceMarker.getPosition());
            bounds.extend(destMarker.getPosition());
            map.fitBounds(bounds);
        }
        drawRouteLine();
    });

    setupAutocomplete('source', sourceMarker);
    setupAutocomplete('destination', destMarker);
};

function drawRouteLine() {
    if (!map || !sourceMarker || !destMarker) return;
    if (routeLine) {
        routeLine.setMap(null);
    }
    
    const isDark = document.body.getAttribute('data-theme') === 'dark';
    
    // Draw beautiful dashed line on Google Maps
    const lineSymbol = {
        path: 'M 0,-1 0,1',
        strokeOpacity: 1,
        scale: 4
    };

    routeLine = new google.maps.Polyline({
        path: [sourceMarker.getPosition(), destMarker.getPosition()],
        strokeColor: isDark ? '#4cc9f0' : '#4361ee',
        strokeOpacity: 0,
        strokeWeight: 4,
        icons: [{
            icon: lineSymbol,
            offset: '0',
            repeat: '20px'
        }],
        map: map
    });
}

function updateMapTheme(theme) {
    if (!map) return;
    if (theme === 'dark') {
        map.setOptions({ styles: getDarkMapStyle() });
    } else {
        map.setOptions({ styles: [] });
    }
    // Re-draw route line to adapt color
    drawRouteLine();
}

function reverseGeocode(latLng, inputId) {
    const lat = typeof latLng.lat === 'function' ? latLng.lat() : latLng.lat;
    const lng = typeof latLng.lng === 'function' ? latLng.lng() : latLng.lng;
    
    // Sync lat/lng immediately to state coordinates as a full object
    if (inputId === 'source') {
        pickupLocation = { 
            lat: lat, 
            lng: lng, 
            address: pickupLocation ? pickupLocation.address : "" 
        };
        pickupInput = pickupLocation.address || `${lat}, ${lng}`;
        const inputElem = document.getElementById('source');
        if (inputElem) inputElem.value = pickupInput;
    } else if (inputId === 'destination') {
        dropLocation = { 
            lat: lat, 
            lng: lng, 
            address: dropLocation ? dropLocation.address : "" 
        };
        dropInput = dropLocation.address || `${lat}, ${lng}`;
        const inputElem = document.getElementById('destination');
        if (inputElem) inputElem.value = dropInput;
    }

    try {
        if (!geocoder || typeof geocoder.geocode !== 'function') {
            console.warn("Google Geocoder is not initialized or invalid. Falling back to Nominatim.");
            reverseGeocodeNominatim(latLng, inputId);
            return;
        }
        
        geocoder.geocode({ location: latLng }, (results, status) => {
            try {
                if (status === "OK" && results[0]) {
                    const address = results[0].formatted_address;
                    
                    // Sync address to state
                    if (inputId === 'source') {
                        pickupLocation = { lat, lng, address };
                        pickupInput = address;
                        const inputElem = document.getElementById('source');
                        if (inputElem) inputElem.value = address;
                    } else if (inputId === 'destination') {
                        dropLocation = { lat, lng, address };
                        dropInput = address;
                        const inputElem = document.getElementById('destination');
                        if (inputElem) inputElem.value = address;
                    }
                } else {
                    console.warn("Google Geocoding callback returned status: " + status + ". Falling back to Nominatim.");
                    reverseGeocodeNominatim(latLng, inputId);
                }
            } catch (innerErr) {
                console.error("Error in geocode callback, falling back to Nominatim:", innerErr);
                reverseGeocodeNominatim(latLng, inputId);
            }
        });
    } catch (err) {
        console.error("Synchronous error during Google Geocoding call, falling back to Nominatim:", err);
        reverseGeocodeNominatim(latLng, inputId);
    }
}

function reverseGeocodeNominatim(latLng, inputId) {
    const lat = typeof latLng.lat === 'function' ? latLng.lat() : latLng.lat;
    const lng = typeof latLng.lng === 'function' ? latLng.lng() : latLng.lng;
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`;
    
    fetch(url)
        .then(res => {
            if (!res.ok) throw new Error("Network request failed");
            return res.json();
        })
        .then(data => {
            if (data && data.display_name) {
                const address = data.display_name;
                
                // Sync address to state
                if (inputId === 'source') {
                    pickupLocation = { lat, lng, address };
                    pickupInput = address;
                    const inputElem = document.getElementById('source');
                    if (inputElem) inputElem.value = address;
                } else if (inputId === 'destination') {
                    dropLocation = { lat, lng, address };
                    dropInput = address;
                    const inputElem = document.getElementById('destination');
                    if (inputElem) inputElem.value = address;
                }
            } else {
                throw new Error("Invalid address data returned");
            }
        })
        .catch(err => {
            console.warn("Nominatim geocoder failed. Falling back to local coordinates: ", err);
            const latVal = typeof lat === 'number' ? lat : parseFloat(lat);
            const lngVal = typeof lng === 'number' ? lng : parseFloat(lng);
            const address = `Bengaluru Marker Location (${latVal.toFixed(4)}, ${lngVal.toFixed(4)})`;
            
            // Sync address to state
            if (inputId === 'source') {
                pickupLocation = { lat, lng, address };
                pickupInput = address;
                const inputElem = document.getElementById('source');
                if (inputElem) inputElem.value = address;
            } else if (inputId === 'destination') {
                dropLocation = { lat, lng, address };
                dropInput = address;
                const inputElem = document.getElementById('destination');
                if (inputElem) inputElem.value = address;
            }
        });
}

function setupAutocomplete(inputId, marker) {
    const input = document.getElementById(inputId);
    const autocomplete = new google.maps.places.Autocomplete(input);
    autocomplete.bindTo("bounds", map);
    
    autocomplete.addListener("place_changed", () => {
        const place = autocomplete.getPlace();
        if (!place.geometry || !place.geometry.location) return;
        
        marker.setPosition(place.geometry.location);
        
        const bounds = new google.maps.LatLngBounds();
        bounds.extend(sourceMarker.getPosition());
        bounds.extend(destMarker.getPosition());
        map.fitBounds(bounds);
        
        // Sync place data to coordinate state
        const lat = place.geometry.location.lat();
        const lng = place.geometry.location.lng();
        const address = place.formatted_address || place.name;
        
        if (inputId === 'source') {
            pickupLocation = { lat, lng, address };
            pickupInput = address;
            input.value = address;
        } else if (inputId === 'destination') {
            dropLocation = { lat, lng, address };
            dropInput = address;
            input.value = address;
        }
        
        // Re-draw route line
        drawRouteLine();
    });
}

function getDarkMapStyle() {
    return [
        { elementType: "geometry", stylers: [{ color: "#242f3e" }] },
        { elementType: "labels.text.stroke", stylers: [{ color: "#242f3e" }] },
        { elementType: "labels.text.fill", stylers: [{ color: "#746855" }] },
        {
            featureType: "administrative.locality",
            elementType: "labels.text.fill",
            stylers: [{ color: "#d59563" }],
        },
        {
            featureType: "poi",
            elementType: "labels.text.fill",
            stylers: [{ color: "#d59563" }],
        },
        {
            featureType: "poi.park",
            elementType: "geometry",
            stylers: [{ color: "#263c3f" }],
        },
        {
            featureType: "poi.park",
            elementType: "labels.text.fill",
            stylers: [{ color: "#6b9a76" }],
        },
        {
            featureType: "road",
            elementType: "geometry",
            stylers: [{ color: "#38414e" }],
        },
        {
            featureType: "road",
            elementType: "geometry.stroke",
            stylers: [{ color: "#212a37" }],
        },
        {
            featureType: "road",
            elementType: "labels.text.fill",
            stylers: [{ color: "#9ca5b3" }],
        },
        {
            featureType: "road.highway",
            elementType: "geometry",
            stylers: [{ color: "#746855" }],
        },
        {
            featureType: "road.highway",
            elementType: "geometry.stroke",
            stylers: [{ color: "#1f2835" }],
        },
        {
            featureType: "road.highway",
            elementType: "labels.text.fill",
            stylers: [{ color: "#f3d19c" }],
        },
        {
            featureType: "transit",
            elementType: "geometry",
            stylers: [{ color: "#2f3948" }],
        },
        {
            featureType: "transit.station",
            elementType: "labels.text.fill",
            stylers: [{ color: "#d59563" }],
        },
        {
            featureType: "water",
            elementType: "geometry",
            stylers: [{ color: "#17263c" }],
        },
        {
            featureType: "water",
            elementType: "labels.text.fill",
            stylers: [{ color: "#515c6d" }],
        },
        {
            featureType: "water",
            elementType: "labels.text.stroke",
            stylers: [{ color: "#17263c" }],
        },
    ];
}
