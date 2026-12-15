package com.mystore.orderbillingsystem.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.mystore.orderbillingsystem.entity.Invoice;
import com.mystore.orderbillingsystem.entity.Order;

public interface InvoiceRepository extends JpaRepository<Invoice, Long> {

    List<Invoice> findByPaymentStatus(String paymentStatus);

    List<Invoice> findByOrderUsername(String username);

    Optional<Invoice> findByOrder(Order order);

}
