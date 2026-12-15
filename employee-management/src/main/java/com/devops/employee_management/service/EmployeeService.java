package com.devops.employee_management.service;

import com.devops.employee_management.client.DepartmentResponse;
import com.devops.employee_management.entity.Employee;
import com.devops.employee_management.repository.EmployeeRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class EmployeeService {

    private final EmployeeRepository employeeRepository;
    private final RestClient departmentRestClient;

    public EmployeeService(
            EmployeeRepository employeeRepository,
            RestClient departmentRestClient) {
        this.employeeRepository = employeeRepository;
        this.departmentRestClient = departmentRestClient;
    }

    public Employee saveEmployee(Employee employee) {
        validateDepartment(employee.getDepartmentId());
        return employeeRepository.save(employee);
    }

    public List<Employee> getAllEmployees() {
        return employeeRepository.findAll();
    }

    public Employee getEmployeeById(Long id) {
        return employeeRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Employee not found: " + id));
    }

    public Employee updateEmployee(Long id, Employee employee) {
        Employee existingEmployee = getEmployeeById(id);

        validateDepartment(employee.getDepartmentId());

        existingEmployee.setFirstName(employee.getFirstName());
        existingEmployee.setLastName(employee.getLastName());
        existingEmployee.setEmail(employee.getEmail());
        existingEmployee.setDepartmentId(employee.getDepartmentId());
        existingEmployee.setSalary(employee.getSalary());

        return employeeRepository.save(existingEmployee);
    }

    public void deleteEmployee(Long id) {
        Employee employee = getEmployeeById(id);
        employeeRepository.delete(employee);
    }

    private void validateDepartment(Long departmentId) {
        try {
            DepartmentResponse department = departmentRestClient.get()
                    .uri("/api/departments/{id}", departmentId)
                    .retrieve()
                    .body(DepartmentResponse.class);

            if (department == null || department.id() == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Department Service returned an invalid response");
            }

        } catch (RestClientResponseException ex) {
            if (ex.getStatusCode().value() == 404) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Department does not exist: " + departmentId);
            }

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Department Service returned HTTP " + ex.getStatusCode().value());

        } catch (RestClientException ex) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Unable to communicate with Department Service");
        }
    }
}
