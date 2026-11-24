
package com.medifind.backend.config;

import jakarta.servlet.DispatcherType;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;

import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http) throws Exception {

        http
            // Enable CORS processing in Spring Security
            .cors(Customizer.withDefaults())

            .csrf(csrf -> csrf.disable())

            .sessionManagement(session ->
                session.sessionCreationPolicy(
                    SessionCreationPolicy.STATELESS
                )
            )

            .authorizeHttpRequests(auth -> auth

                // Allow Spring Boot error dispatches
                .dispatcherTypeMatchers(
                    DispatcherType.ERROR
                ).permitAll()

                // Allow CORS preflight requests
                .requestMatchers(
                    HttpMethod.OPTIONS,
                    "/**"
                ).permitAll()

                // Pharmacy management - PHARMACY only
                .requestMatchers(
                    "/api/pharmacy-management",
                    "/api/pharmacy-management/**"
                ).hasRole("PHARMACY")

                // Medicine requests - USER only
                .requestMatchers(
                    "/api/medicine-requests",
                    "/api/medicine-requests/**"
                ).hasRole("USER")

                // Pharmacy requests - PHARMACY only
                .requestMatchers(
                    "/api/pharmacy-requests",
                    "/api/pharmacy-requests/**"
                ).hasRole("PHARMACY")

                // Public health endpoints
                .requestMatchers(
                    "/api/health",
                    "/actuator/health"
                ).permitAll()

                // Public registration and login
                .requestMatchers(
                    HttpMethod.POST,
                    "/api/auth/register",
                    "/api/auth/login"
                ).permitAll()

                // Public medicine search
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/medicines",
                    "/api/medicines/**"
                ).permitAll()

                // Public pharmacy search
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/pharmacies",
                    "/api/pharmacies/**"
                ).permitAll()

                // Authenticated user profile
                .requestMatchers(
                    "/api/auth/me"
                ).authenticated()

                // Reservations - USER only
                .requestMatchers(
                    "/api/reservations",
                    "/api/reservations/**"
                ).hasRole("USER")

                // Pharmacy reservations - PHARMACY only
                .requestMatchers(
                    "/api/pharmacy-reservations",
                    "/api/pharmacy-reservations/**"
                ).hasRole("PHARMACY")

                // All other endpoints require authentication
                .anyRequest().authenticated()
            )

            // JWT Bearer authentication
            .oauth2ResourceServer(oauth2 -> oauth2
                .jwt(jwt -> jwt
                    .jwtAuthenticationConverter(
                        jwtAuthenticationConverter()
                    )
                )
            )

            .httpBasic(basic -> basic.disable())
            .formLogin(form -> form.disable());

        return http.build();
    }

    // CORS configuration for local development
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {

        CorsConfiguration config =
                new CorsConfiguration();

        // Allow Expo Web on the local computer
        config.setAllowedOrigins(List.of(
            "http://localhost:8081",
            "http://127.0.0.1:8081"
        ));

        config.setAllowedMethods(List.of(
            "GET",
            "POST",
            "PUT",
            "PATCH",
            "DELETE",
            "OPTIONS"
        ));

        config.setAllowedHeaders(List.of(
            "Authorization",
            "Content-Type",
            "Accept"
        ));

        config.setAllowCredentials(false);

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration(
            "/api/**",
            config
        );

        return source;
    }

    @Bean
    public JwtAuthenticationConverter
            jwtAuthenticationConverter() {

        JwtAuthenticationConverter converter =
                new JwtAuthenticationConverter();

        converter.setJwtGrantedAuthoritiesConverter(jwt -> {

            String role = jwt.getClaimAsString("role");

            if ("USER".equals(role) ||
                "PHARMACY".equals(role)) {

                return List.of(
                    new SimpleGrantedAuthority(
                        "ROLE_" + role
                    )
                );
            }

            return List.of();
        });

        return converter;
    }
}
