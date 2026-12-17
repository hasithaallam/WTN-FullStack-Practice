# Student Management REST API

## 1. Project Overview
Student Management REST API is a Spring Boot application designed to manage student records through RESTful web services.

## 2. Technologies Used
- Java 21
- Spring Boot 4.0.10
- Maven
- Spring Web MVC
- Postman

## 3. Project Architecture
- Model: Student.java
- Service: StudentService.java
- Controller: StudentController.java

## 4. API Operations

| HTTP Method | Endpoint | Description |
|---|---|---|
| POST | /students | Create student |
| GET | /students | Get all students |
| GET | /students/{id} | Get student by ID |
| PUT | /students/{id} | Update student |
| DELETE | /students/{id} | Delete student |

## 5. Base URL
http://localhost:8080

## 6. How to Run the Application

```bash
.\mvnw.cmd spring-boot:run
```

## 7. API Testing
All REST API endpoints are tested using Postman.

## 8. Current Project Status
Day 01 – Spring Boot REST API development and endpoint testing completed.