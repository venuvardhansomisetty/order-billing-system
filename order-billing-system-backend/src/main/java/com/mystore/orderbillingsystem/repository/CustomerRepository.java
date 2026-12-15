package com.mystore.orderbillingsystem.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.mystore.orderbillingsystem.entity.Customer;

public interface CustomerRepository extends JpaRepository<Customer, Long> {

    Optional<Customer> findFirstByEmail(String email);

    Optional<Customer> findFirstByName(String name);

}
