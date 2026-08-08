# RideCompare

RideCompare is a modern Java Full Stack web application that helps users compare estimated transportation fares between Uber, Ola, and Rapido based on their pickup and destination locations.

## Tech Stack
- **Frontend**: HTML5, CSS3, Bootstrap 5, JavaScript (Vanilla)
- **Backend**: Java 17, Spring Boot 3.2.x, REST APIs
- **Database**: MySQL
- **Integrations**: Google Maps Distance Matrix API (Mocked fallback if key missing)

## Features
- Beautiful glassmorphism UI with Dark Mode support.
- Interactive animations and responsive Bootstrap cards.
- Compares Uber, Ola, and Rapido fares based on distance.
- Highlights the cheapest option automatically.
- Stores search history in the MySQL database.

## Prerequisites
- Java 17 or higher
- Maven 3.6+
- MySQL Server 8+

## Setup Instructions

1. **Database Setup**
   - Start your MySQL server.
   - Run the script located in `database/schema.sql` to create the database and tables.
   - Alternatively, you can run: `mysql -u root -p < database/schema.sql`
   - By default, the app expects username `root` and password `root` or empty. Update `src/main/resources/application.properties` if your credentials differ.

2. **Configure API Key (Optional)**
   - To use real Google Maps data, open `src/main/resources/application.properties`.
   - Update `google.maps.api.key=YOUR_API_KEY_HERE`.
   - If left empty, the application will use a mock service to calculate distance and time so it still functions fully.

3. **Running the Application**
   - Open a terminal in the project root directory.
   - Run `mvn spring-boot:run`.
   - The application will start on port 8080.
   - Access the app via `http://localhost:8080`.

## Directory Structure
- `src/main/java/com/ridecompare/controllers`: REST API and Web Controllers.
- `src/main/java/com/ridecompare/models`: JPA Entities (`User`, `SearchHistory`).
- `src/main/java/com/ridecompare/repositories`: Spring Data JPA Interfaces.
- `src/main/java/com/ridecompare/services`: Business logic (Fare formulas, Maps API).
- `src/main/resources/templates`: Thymeleaf HTML views (`index.html`).
- `src/main/resources/static`: CSS and JS files for the frontend.
- `database`: SQL schema initialization script.
