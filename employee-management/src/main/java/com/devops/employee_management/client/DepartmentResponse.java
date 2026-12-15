package com.devops.employee_management.client;

public record DepartmentResponse(
        Long id,
        String name,
        String description
) {}
