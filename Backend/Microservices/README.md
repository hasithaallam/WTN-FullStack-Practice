# Wipro TalentNext – Student Management Microservices

## 1. Project Overview

The Student Management Microservices Application is developed as part of the Wipro TalentNext Hands-on Lab Exercises.

This project follows a microservices architecture using Spring Boot. It consists of independent services for managing student details, course information, and student marks.

The application uses Spring Cloud Netflix Eureka for service registration and discovery and Spring Cloud Gateway for centralized API routing.

## 2. Project Objectives

- Develop independent RESTful microservices.
- Implement CRUD operations for students, courses, and marks.
- Integrate PostgreSQL databases with Spring Boot.
- Implement service registration and discovery using Eureka.
- Configure centralized API routing using Spring Cloud Gateway.
- Test REST APIs using Postman.

## 3. System Architecture

The application contains five major components:

1. API Gateway
2. Eureka Server
3. Student Service
4. Course Service
5. Marks Service

### Architecture Diagram

```mermaid
flowchart TB
    A["Client / Postman"] --> B["API Gateway : 8080"]

    B --> C["Student Service : 8084"]
    B --> D["Course Service : 8082"]
    B --> E["Marks Service : 8083"]

    C --> F[("Student PostgreSQL DB")]
    D --> G[("Course PostgreSQL DB")]
    E --> H[("Marks PostgreSQL DB")]

    C -. "Registration" .-> I["Eureka Server : 8761"]
    D -. "Registration" .-> I
    E -. "Registration" .-> I
    B -. "Service Discovery" .-> I
```

### Architecture Explanation

- **API Gateway:** Acts as the single entry point for client requests.
- **Eureka Server:** Maintains the registry of available microservices.
- **Student Service:** Manages student information.
- **Course Service:** Manages course information.
- **Marks Service:** Manages student marks.
- **PostgreSQL:** Stores the data of each service in its respective database.

## 4. Technologies Used

| Technology | Purpose |
|---|---|
| Java 21 | Programming language |
| Spring Boot 4.0.11 | Backend application development |
| Spring Cloud 2025.1.6 | Microservices integration |
| Spring Data JPA | Database interaction |
| PostgreSQL | Relational database |
| Spring Cloud Netflix Eureka | Service discovery |
| Spring Cloud Gateway | API routing |
| Maven | Dependency management and build |
| Postman | API testing |
| Visual Studio Code | Development environment |

## 5. Microservices and Port Numbers

| Service | Port |
|---|---:|
| API Gateway | 8080 |
| Eureka Server | 8761 |
| Course Service | 8082 |
| Marks Service | 8083 |
| Student Service | 8084 |

## 6. Database Configuration

The application uses separate PostgreSQL databases.

| Service | Database |
|---|---|
| Student Service | student_service_db |
| Course Service | course_service_db |
| Marks Service | marks_service_db |

Database connection configuration is maintained in the respective `application.properties` files.

The database password is supplied using the `DB_PASSWORD` environment variable.

## 7. API Endpoints

All the following endpoints are exposed through the API Gateway.

### 7.1 Student Service

Base URL:

`http://localhost:8080/student-service/api/students`

| HTTP Method | Endpoint | Operation |
|---|---|---|
| GET | `/api/students` | Get all students |
| GET | `/api/students/{id}` | Get student by ID |
| POST | `/api/students` | Add a student |
| PUT | `/api/students/{id}` | Update a student |
| DELETE | `/api/students/{id}` | Delete a student |

### 7.2 Course Service

Base URL:

`http://localhost:8080/course-service/api/courses`

| HTTP Method | Endpoint | Operation |
|---|---|---|
| GET | `/api/courses` | Get all courses |
| GET | `/api/courses/{id}` | Get course by ID |
| POST | `/api/courses` | Add a course |
| PUT | `/api/courses/{id}` | Update a course |
| DELETE | `/api/courses/{id}` | Delete a course |

### 7.3 Marks Service

Base URL:

`http://localhost:8080/marks-service/api/marks`

| HTTP Method | Endpoint | Operation |
|---|---|---|
| GET | `/api/marks` | Get all marks |
| GET | `/api/marks/{id}` | Get marks by ID |
| POST | `/api/marks` | Add marks |
| PUT | `/api/marks/{id}` | Update marks |
| DELETE | `/api/marks/{id}` | Delete marks |

## 8. Eureka Service Registry

Eureka Server Dashboard:

`http://localhost:8761`

The Eureka Server registers and maintains the service instances.

The API Gateway uses service discovery to route client requests to the registered services.

Registered components:

- API-GATEWAY
- STUDENT-SERVICE
- COURSE-SERVICE
- MARKS-SERVICE

## 9. How to Run the Application

Start the applications in the following order.

### Step 1: Start Eureka Server

Open the eureka-server project terminal:

```powershell
.\mvnw.cmd spring-boot:run
```

### Step 2: Start Student Service

Open the student-service project terminal:

```powershell
$env:DB_PASSWORD="YOUR_DATABASE_PASSWORD"
.\mvnw.cmd spring-boot:run
```

### Step 3: Start Course Service

Open the course-service project terminal:

```powershell
$env:DB_PASSWORD="YOUR_DATABASE_PASSWORD"
.\mvnw.cmd spring-boot:run
```

### Step 4: Start Marks Service

Open the marks-service project terminal:

```powershell
$env:DB_PASSWORD="YOUR_DATABASE_PASSWORD"
.\mvnw.cmd spring-boot:run
```

### Step 5: Start API Gateway

Open the api-gateway project terminal:

```powershell
.\mvnw.cmd spring-boot:run
```

Replace `YOUR_DATABASE_PASSWORD` with your local PostgreSQL password. Never commit the actual password to Git.

## 10. API Testing Using Postman

The REST APIs are tested using Postman.

Postman Collection Name:

`Wipro Microservices Testing`

The collection is organized into:

- Student Service
- Course Service
- Marks Service

The collection contains requests for creating, retrieving, updating, and deleting records.

Exported Postman collection:

`Wipro-Microservices-Testing.postman_collection.json`

## 11. Project Folder Structure

```text
Microservices/
│
├── api-gateway/
│   ├── src/
│   ├── pom.xml
│   └── mvnw.cmd
│
├── course-service/
│   ├── src/
│   ├── pom.xml
│   └── mvnw.cmd
│
├── eureka-server/
│   ├── src/
│   ├── pom.xml
│   └── mvnw.cmd
│
├── marks-service/
│   ├── src/
│   ├── pom.xml
│   └── mvnw.cmd
│
├── student-service/
│   ├── src/
│   ├── pom.xml
│   └── mvnw.cmd
│
├── Wipro-Microservices-Testing.postman_collection.json
└── README.md
```

## 12. Expected HTTP Response Codes

| Status Code | Description |
|---|---|
| 200 OK | Request successful |
| 201 Created | Resource created successfully |
| 204 No Content | Resource deleted successfully |
| 400 Bad Request | Invalid request data |
| 404 Not Found | Requested resource not found |
| 500 Internal Server Error | Server-side error |

## 13. Conclusion

The Wipro TalentNext Student Management Microservices project demonstrates the development of independent Spring Boot REST services with PostgreSQL database integration.

Spring Cloud Netflix Eureka provides service registration and discovery, while Spring Cloud Gateway provides centralized routing.

The project provides practical experience in microservices architecture, REST API development, database connectivity, service discovery, API Gateway configuration, and API testing.

---

**Project:** Wipro TalentNext – Student Management Microservices

**Technology:** Java, Spring Boot, Spring Cloud, PostgreSQL

**API Testing:** Postman