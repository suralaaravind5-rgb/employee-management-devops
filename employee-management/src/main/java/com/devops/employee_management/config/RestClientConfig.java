package com.devops.employee_management.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestClient;

@Configuration
public class RestClientConfig {

    @Bean
    public RestClient departmentRestClient(
            @Value("${department-service.url}") String departmentServiceUrl) {

        return RestClient.builder()
                .baseUrl(departmentServiceUrl)
                .build();
    }
}
