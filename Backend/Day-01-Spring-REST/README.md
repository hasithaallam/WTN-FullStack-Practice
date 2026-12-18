# Student Management REST API

## 1. Project Overview

Student Management REST API is a Spring Boot-based backend application designed to manage student records and related academic information through RESTful web services.

The application supports CRUD operations, database integration, entity relationships, validation, exception handling, pagination, sorting, derived queries, and JPQL queries.

## 2. Technologies Used

- Java 21
- Spring Boot 4.0.10
- Spring Web MVC
- Spring Data JPA
- Hibernate
- PostgreSQL
- Maven
- Jakarta Validation
- JUnit 5
- Mockito
- MockMvc
- Postman

## 3. Project Architecture

The application follows a layered architecture.

- **Model:** Student, Course, Address, Department
- **Repository:** Spring Data JPA repositories
- **Service:** Business logic and database operations
- **Controller:** REST API endpoints
- **Exception:** Global exception handling
- **Test:** Unit tests and controller tests

## 4. Features Implemented

- Student CRUD operations
- PostgreSQL database integration
- Input validation
- Global exception handling
- Pagination and sorting
- Derived query methods
- JPQL queries
- Student–Course Many-to-One relationship
- Student–Course Many-to-Many relationship
- Student–Address One-to-One relationship
- Department–Student One-to-Many relationship
- Unit and controller testing

## 5. API Endpoints

### Student APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/students` | Create student |
| GET | `/api/students` | Get all students |
| GET | `/api/students/{id}` | Get student by ID |
| PUT | `/api/students/{id}` | Update student |
| DELETE | `/api/students/{id}` | Delete student |
| GET | `/api/students/department/{department}` | Find by department |
| GET | `/api/students/name/{studentName}` | Find by name |
| GET | `/api/students/marks-greater-than/{marks}` | Find by marks |
| GET | `/api/students/page` | Pagination and sorting |

### JPQL APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/students/jpql/department/{department}` | Find by department |
| GET | `/api/students/jpql/marks-greater-than/{marks}` | Find by marks |
| GET | `/api/students/jpql/name/{name}` | Find by name |
| GET | `/api/students/jpql/marks-between` | Find between marks |
| GET | `/api/students/jpql/sort-by-marks` | Sort by marks |

### Course APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/courses` | Add course |
| GET | `/api/courses` | Get all courses |
| GET | `/api/courses/{id}` | Get course by ID |
| DELETE | `/api/courses/{id}` | Delete course |

### Address APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/addresses` | Add address |
| GET | `/api/addresses` | Get all addresses |
| GET | `/api/addresses/{id}` | Get address by ID |

### Department APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/departments` | Add department |
| GET | `/api/departments` | Get all departments |
| GET | `/api/departments/{id}` | Get department by ID |
| DELETE | `/api/departments/{id}` | Delete department |

### Relationship APIs

| Method | Endpoint | Description |
|---|---|---|
| PUT | `/api/students/{studentId}/course/{courseId}` | Assign one course |
| PUT | `/api/students/{studentId}/courses` | Assign multiple courses |
| PUT | `/api/students/{studentId}/address/{addressId}` | Assign address |
| PUT | `/api/students/{studentId}/department/{departmentId}` | Assign department |

## 6. Pagination and Sorting

Example request:

`GET /api/students/page?page=0&size=5&sortBy=studentName&direction=asc`

Supported parameters:

- page: Page number
- size: Number of records per page
- sortBy: Field used for sorting
- direction: asc or desc

## 7. Database Configuration

Database: PostgreSQL

Database name: `validator_db`

Configure database connection details in:

`src/main/resources/application.properties`

Do not commit database passwords or other secrets to GitHub.

## 8. Base URL

`http://localhost:8081`

## 9. How to Run the Application

### Step 1: Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### Step 2: Navigate to the Project Folder

```bash
cd Backend/Day-01-Spring-REST
```

### Step 3: Run the Application

```powershell
.\mvnw.cmd spring-boot:run
```

### Step 4: Test APIs

Open Postman and use:

`http://localhost:8081/api/students`

## 10. Testing

Run all tests using:

```powershell
.\mvnw.cmd clean test
```

Testing includes:

- StudentService unit tests
- StudentController tests
- Application context test
- Input validation testing
- REST API testing using Postman

## 11. Current Project Status

- Spring Boot REST API development: Completed
- Student CRUD operations: Completed
- PostgreSQL integration: Completed
- Validation and exception handling: Completed
- Pagination and sorting: Completed
- Derived queries and JPQL: Completed
- Entity relationships: Implemented and tested
- Unit and controller tests: Passed
- Maven clean test: BUILD SUCCESS

## 12. Future Enhancements

- Spring Security and JWT authentication
- Role-based access control
- API documentation using Swagger/OpenAPI
- Frontend integration

---

**Project:** Student Management REST API  
**Program:** Wipro TalentNext - Full Stack Java Practice  
**Backend:** Spring Boot and PostgreSQL
