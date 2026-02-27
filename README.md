# Human Resource Management System (HRMS)

## 📌 Project Overview

The **Human Resource Management System (HRMS)** is a full‑stack web application designed to manage employee information, departments, payroll, and leave management within an organization. This project consists of:

* **Frontend:** React.js with Vite
* **Backend:** Spring Boot (Java)
* **Database:** H2 Database (in‑memory)
* **API Communication:** REST APIs using Axios

The system enables efficient HR operations such as employee management, leave tracking, department organization, and payroll processing.

---

## 🧱 Project Architecture

```
HRMS PROJECT
│
├── hrms-frontend/        # React frontend application
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│
├── officeTask/           # Spring Boot backend application
│   ├── pom.xml
│   ├── src/main/java/com/example/officeTask/
│   │   ├── configuration/
│   │   ├── controller/
│   │   ├── dto/
│   │   ├── enums/
│   │   ├── mapper/
│   │   ├── model/
│   │   ├── repository/
│   │   └── service/
│   └── src/main/resources/
│
└── package-lock.json
```

---

## 🚀 Features

### Employee Management

* Add new employees
* Update employee details
* View employee list
* Manage employee status

### Department Management

* Create and manage departments
* Assign employees to departments
* View department payroll details

### Leave Management

* Apply for leave
* Approve/reject leave requests
* Track leave status and history
* Leave summary tracking

### Payroll Management

* Manage employee salary details
* Calculate payroll
* View payroll records

### Security

* Spring Security integration
* Role‑based access control

---

## 🛠️ Technology Stack

### Frontend

* React.js 18
* Vite
* React Router DOM
* Axios
* HTML, CSS, JavaScript

### Backend

* Java 17
* Spring Boot 4
* Spring Web MVC
* Spring Data JPA
* Spring Security
* Hibernate
* Lombok

### Database

* H2 Database (In‑Memory)

### Build Tools

* Maven (Backend)
* Node.js & npm (Frontend)

---

## ⚙️ Installation and Setup

### Prerequisites

Make sure you have installed:

* Java 17+
* Maven
* Node.js 18+
* npm

---

## 🔧 Backend Setup (Spring Boot)

1. Navigate to backend folder:

```
cd officeTask
```

2. Run the application:

```
./mvnw spring-boot:run
```

or

```
mvn spring-boot:run
```

3. Backend will start at:

```
http://localhost:8080
```

4. H2 Database Console:

```
http://localhost:8080/h2-console
```

---

## 🎨 Frontend Setup (React)

1. Navigate to frontend folder:

```
cd hrms-frontend
```

2. Install dependencies:

```
npm install
```

3. Run frontend:

```
npm run dev
```

4. Frontend will start at:

```
http://localhost:5173
```

---

## 📡 API Endpoints (Main Modules)


### Employees
- `POST /employees/create` — Create employee (ADMIN/MANAGER)
- `GET /employees` — List all employees
- `GET /employees/{id}` — Get by ID
- `PUT /employees/{id}` — Update employee
- `DELETE /employees/{id}` — Soft delete (INACTIVE)
- `POST /employees/createManager` — Create manager (CEO only)

### Departments
- `POST /department/create` — Create department
- `GET /department/departments` — List all
- `GET /department/{id}` — Get by ID
- `GET /department/{id}/employees` — Get dept employees
- `POST /department/{id}/employees` — Add employee to dept
- `PUT /department/{deptId}/assign/{empId}` — Assign manager

### Leaves
- `POST /leaves/leaveRequest` — Apply for leave (EMPLOYEE)
- `GET /leaves/allLeaves` — All leaves (ADMIN/MANAGER)
- `GET /leaves/leaveStatus` — My leaves (EMPLOYEE)
- `GET /leaves/active-today` — Today's leaves
- `PUT /leaves/{id}/approve` — Approve leave
- `PUT /leaves/{id}/reject` — Reject leave
- `GET /leaves/{id}/leaves/summary` — Summary per employee

### Payroll
- `GET /payroll/{id}?month=2&year=2026` — Employee payroll
- `GET /payroll/all?month=2&year=2026` — All employees payroll
- `GET /payroll/department/{deptId}` — Dept payroll

### Analytics
- `GET /analytics/overview` — Full analytics dashboard data

### Reports (Java 8 Streams)
- `GET /reports/top-earners?limit=5` — Top earners
- `GET /reports/recent-joiners?months=6` — Recent joiners
- `GET /reports/department-headcount` — Headcount by dept
- `GET /reports/high-salary-departments?threshold=70000` — High salary depts
- `GET /reports/salary-partition` — Above/below avg partition
- `GET /reports/leave-summary` — Leave days per employee

## 🔐 Security

* Implemented using Spring Security
* Role‑based authorization
* Secure REST endpoints

---

## 🗄️ Database

* Uses H2 in‑memory database
* Data resets when application restarts
* Can be configured to use MySQL/PostgreSQL

---

## 📁 Backend Package Structure

```
configuration/   → Security and CORS configuration
controller/      → REST Controllers
service/         → Business logic
repository/      → Database access
model/           → Entity classes
dto/             → Data Transfer Objects
mapper/          → Entity‑DTO conversion
enums/           → Enum definitions
```

---

## 📦 Frontend Structure

```
src/
 ├── components/
 ├── pages/
 ├── services/
 ├── App.jsx
 └── main.jsx
```

---

## ▶️ How the System Works

1. User interacts with React frontend
2. Frontend sends HTTP requests using Axios
3. Spring Boot backend processes requests
4. Data stored/retrieved from H2 database
5. Backend returns JSON response
6. Frontend displays data

---

## 🧪 Testing

Backend includes test dependencies:

* spring-boot-starter-test
* validation test
* webmvc test

---

## 👨‍💻 Author

Likhitha
---

## 📄 License

This project is for educational/demo purposes.

---

## ✅ Conclusion

This HRMS system demonstrates a complete full‑stack implementation using React and Spring Boot, covering essential HR operations including employee, leave, department, and payroll management.
