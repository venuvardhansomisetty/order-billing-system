package com.mystore.orderbillingsystem.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.mystore.orderbillingsystem.entity.Order;

public interface OrderRepository extends JpaRepository<Order, Long> {

    List<Order> findByUsername(String username);

}
