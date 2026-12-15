package com.mystore.orderbillingsystem.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.mystore.orderbillingsystem.entity.Invoice;
import com.mystore.orderbillingsystem.entity.Order;
import com.mystore.orderbillingsystem.repository.InvoiceRepository;
import com.mystore.orderbillingsystem.repository.OrderRepository;

@RestController
@RequestMapping("/invoices")
public class InvoiceController {

    @Autowired
    private InvoiceRepository invoiceRepository;

    @Autowired
    private OrderRepository orderRepository;

    private boolean isStaff(Authentication auth) {
        return auth != null && auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN")
                        || a.getAuthority().equals("ROLE_CASHIER"));
    }

    @GetMapping
    public List<Invoice> getAllInvoices(Authentication auth) {
        if (isStaff(auth)) {
            return invoiceRepository.findAll();
        }
        return invoiceRepository.findByOrderUsername(auth.getName());
    }

    @PutMapping("/{id}/status/{status}")
    @Transactional
    public Invoice updatePaymentStatus(
            @PathVariable Long id,
            @PathVariable String status) {

        Invoice invoice = invoiceRepository
                .findById(id)
                .orElseThrow(() -> new RuntimeException("Invoice not found"));

        if ("CANCELLED".equalsIgnoreCase(invoice.getPaymentStatus())) {
            throw new RuntimeException("Cancelled invoices cannot be updated");
        }

        String normalizedStatus = status != null ? status.trim().toUpperCase() : "PAID";
        invoice.setPaymentStatus(normalizedStatus);
        Invoice saved = invoiceRepository.save(invoice);

        if ("PAID".equals(normalizedStatus) && invoice.getOrder() != null) {
            Order order = invoice.getOrder();
            order.setStatus("PAID");
            orderRepository.save(order);
        }

        return saved;
    }

    @GetMapping("/pending")
    public List<Invoice> getPendingInvoices(Authentication auth) {
        if (isStaff(auth)) {
            return invoiceRepository.findByPaymentStatus("PENDING");
        }
        return invoiceRepository.findByOrderUsername(auth.getName()).stream()
                .filter(inv -> "PENDING".equalsIgnoreCase(inv.getPaymentStatus()))
                .toList();
    }
}
