package com.example.officeTask.service;

import com.example.officeTask.enums.EmployeeStatus;
import com.example.officeTask.enums.LeaveStatus;
import com.example.officeTask.enums.LeaveType;
import com.example.officeTask.enums.Role;
import com.example.officeTask.model.Department;
import com.example.officeTask.model.Employee;
import com.example.officeTask.model.Leave;
import com.example.officeTask.model.User;
import com.example.officeTask.repository.DepartmentRepository;
import com.example.officeTask.repository.EmployeeRepository;
import com.example.officeTask.repository.LeaveRepository;
import com.example.officeTask.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.LocalDate;

@Component
@RequiredArgsConstructor
public class DataLoader implements CommandLineRunner {

    private final UserRepository       userRepository;
    private final EmployeeRepository   employeeRepository;
    private final DepartmentRepository departmentRepository;
    private final LeaveRepository      leaveRepository;
    private final PasswordEncoder      passwordEncoder;

    @Override
    public void run(String... args) {

        // Run only on fresh startup (empty DB)
        if (userRepository.count() > 0) return;

        // ─────────────────────────────────────────────
        // SYSTEM USERS  (no linked Employee)
        // ─────────────────────────────────────────────
        User admin = createUser("admin", "admin123", Role.ADMIN, null);
        User ceo   = createUser("ceo",   "ceo123",   Role.CEO,   null);
        userRepository.save(admin);
        userRepository.save(ceo);

        // ─────────────────────────────────────────────
        // DEPARTMENT 1 — IT
        // ─────────────────────────────────────────────
        Employee itManager = createEmployee(
                "Likhitha", "likhitha@company.com", "Engineering Manager",
                LocalDate.of(2018, 3, 10), 85000.0, EmployeeStatus.ACTIVE);
        employeeRepository.save(itManager);
        userRepository.save(createUser("likhitha@company.com", "manager123", Role.MANAGER, itManager));

        Department itDept = createDepartment("IT Department", itManager);
        departmentRepository.save(itDept);
        itManager.setDepartment(itDept);
        employeeRepository.save(itManager);

        Employee emp1 = createEmployee(
                "rohith", "rohith@company.com", "Software Engineer",
                LocalDate.of(2020, 1, 15), 60000.0, EmployeeStatus.ACTIVE);
        emp1.setDepartment(itDept);
        employeeRepository.save(emp1);
        userRepository.save(createUser("rohith@company.com", "emp123", Role.EMPLOYEE, emp1));
        

        // ─────────────────────────────────────────────
        // DEPARTMENT 2 — HR
        // ─────────────────────────────────────────────
        Employee hrManager = createEmployee(
                "HARI", "hari@company.com", "HR Manager",
                LocalDate.of(2017, 7, 1), 90000.0, EmployeeStatus.ACTIVE);
        employeeRepository.save(hrManager);
        userRepository.save(createUser("hari@company.com", "manager123", Role.MANAGER, hrManager));

        Department hrDept = createDepartment("HR Department", hrManager);
        departmentRepository.save(hrDept);
        hrManager.setDepartment(hrDept);
        employeeRepository.save(hrManager);
        Employee emp2 = createEmployee(
                "Devesh", "devesh@company.com", "Software Engineer",
                LocalDate.of(2020, 1, 15), 60000.0, EmployeeStatus.ACTIVE);
        emp2.setDepartment(hrDept);
        employeeRepository.save(emp2);
        userRepository.save(createUser("devesh@company.com", "emp123", Role.EMPLOYEE, emp2));

        
        // ─────────────────────────────────────────────
        // DEPARTMENT 3 — non-IT
        // ─────────────────────────────────────────────
        Employee finManager = createEmployee(
                "Prathyusha", "prathyusha@company.com", "Finance Manager",
                LocalDate.of(2016, 11, 20), 95000.0, EmployeeStatus.ACTIVE);
        employeeRepository.save(finManager);
        userRepository.save(createUser("prathyusha@company.com", "manager123", Role.MANAGER, finManager));

        Department finDept = createDepartment("Non-IT Department", finManager);
        departmentRepository.save(finDept);
        finManager.setDepartment(finDept);
        employeeRepository.save(finManager);

        Employee emp3 = createEmployee(
                "raji", "raji@company.com", "Tellecaller",
                LocalDate.of(2020, 8, 3), 55000.0, EmployeeStatus.ACTIVE);
        emp3.setDepartment(finDept);
        employeeRepository.save(emp3);
        userRepository.save(createUser("raji@company.com", "emp123", Role.EMPLOYEE, emp3));


        // ─────────────────────────────────────────────
        // LEAVE RECORDS
        // ─────────────────────────────────────────────

        // emp1 — APPROVED sick leave (past)
        leaveRepository.save(createLeave(emp1,
                LocalDate.of(2025, 1, 6),  LocalDate.of(2025, 1, 8),
                LeaveType.SICK_LEAVE, LeaveStatus.APPROVED, "Fever and cold"));

        // emp2 — PENDING casual leave (future)
        leaveRepository.save(createLeave(emp2,
                LocalDate.of(2026, 3, 10), LocalDate.of(2026, 3, 12),
                LeaveType.CASUAL_LEAVE, LeaveStatus.PENDING, "Family function"));


        leaveRepository.save(createLeave(emp3,
                LocalDate.of(2026, 2, 24), LocalDate.of(2026, 2, 28),
                LeaveType.EARNED_LEAVE, LeaveStatus.APPROVED, "Annual leave"));


        System.out.println("====================================================");
        System.out.println("  DataLoader: Sample data loaded successfully!");
        System.out.println("  Departments : IT, HR, Non-IT");
        System.out.println("  Employees   : 3 (1 INACTIVE)");
        System.out.println("  Managers    : 3");
        System.out.println("  Leave records: 8");
        System.out.println("----------------------------------------------------");
        System.out.println("  SYSTEM CREDENTIALS:");
        System.out.println("  admin / admin123   (ADMIN)");
        System.out.println("  ceo   / ceo123     (CEO)");
        System.out.println("----------------------------------------------------");
        System.out.println("  MANAGER CREDENTIALS:");
        System.out.println("  likhitha@company.com  / manager123  (IT)");
        System.out.println("  hari@company.com / manager123  (HR)");
        System.out.println("  prathyusha@company.com/ manager123  (NON-IT)");
        System.out.println("----------------------------------------------------");
        System.out.println("  EMPLOYEE CREDENTIALS (all use: emp123):");
        System.out.println("  rohith@company.com     (IT)");
        System.out.println("  devesh@company.com (HR)");
         System.out.println("  raji@company.com (NON-IT)");

        System.out.println("====================================================");
    }

    private Employee createEmployee(String name, String email, String designation,
                                    LocalDate joiningDate, Double salary, EmployeeStatus status) {
        Employee e = new Employee();
        e.setName(name);
        e.setEmail(email);
        e.setDesignation(designation);
        e.setJoiningDate(joiningDate);
        e.setSalary(salary);
        e.setStatus(status);
        return e;
    }

    private User createUser(String username, String rawPassword, Role role, Employee employee) {
        User u = new User();
        u.setUsername(username);
        u.setPassword(passwordEncoder.encode(rawPassword));
        u.setRole(role);
        u.setEmployee(employee);
        return u;
    }

    private Department createDepartment(String name, Employee manager) {
        Department d = new Department();
        d.setName(name);
        d.setManager(manager);
        return d;
    }

    private Leave createLeave(Employee employee, LocalDate start, LocalDate end,
                              LeaveType type, LeaveStatus status, String reason) {
        Leave l = new Leave();
        l.setEmployee(employee);
        l.setStartDate(start);
        l.setEndDate(end);
        l.setLeaveType(type);
        l.setLeaveStatus(status);
        l.setReason(reason);
        return l;
    }
}
