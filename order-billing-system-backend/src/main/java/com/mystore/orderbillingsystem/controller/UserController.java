package com.mystore.orderbillingsystem.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.mystore.orderbillingsystem.dto.LoginRequest;
import com.mystore.orderbillingsystem.entity.User;
import com.mystore.orderbillingsystem.repository.UserRepository;
import com.mystore.orderbillingsystem.service.JwtService;

@RestController
@RequestMapping("/users")
public class UserController {

    @Autowired
    private UserRepository userRepository;

    @PostMapping("/register")
    public User registerUser(@RequestBody User user) {
        if (user.getUsername() == null || user.getUsername().isBlank()) {
            throw new RuntimeException("Username is required");
        }
        if (user.getPassword() == null || user.getPassword().isBlank()) {
            throw new RuntimeException("Password is required");
        }
        if (userRepository.findByUsername(user.getUsername()).isPresent()) {
            throw new RuntimeException("Username already exists");
        }

        String requestedRole = user.getRole() == null ? "CUSTOMER" : user.getRole().trim().toUpperCase();
        if (requestedRole.isBlank() || requestedRole.equals("USER")) {
            requestedRole = "CUSTOMER";
        }

        if (requestedRole.equals("ADMIN") || requestedRole.equals("ROLE_ADMIN")) {
            throw new RuntimeException("Admin accounts cannot be registered via login/signup");
        }

        if (!requestedRole.equals("CASHIER") && !requestedRole.equals("CUSTOMER")) {
            throw new RuntimeException("Role must be CASHIER or CUSTOMER");
        }

        user.setRole(requestedRole);
        user.setPassword(passwordEncoder.encode(user.getPassword()));
        return userRepository.save(user);
    }

    @PostMapping("/login")
    public String login(@RequestBody LoginRequest request) {
        User user = userRepository
                .findByUsername(request.getUsername())
                .orElseThrow(() -> new RuntimeException("Invalid password"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new RuntimeException("Invalid password");
        }

        return jwtService.generateToken(user.getUsername(), user.getRole());
    }


@Autowired
private JwtService jwtService;

@Autowired
private PasswordEncoder passwordEncoder;
}