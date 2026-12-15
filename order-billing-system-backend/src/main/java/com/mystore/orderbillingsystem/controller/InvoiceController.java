package com.mystore.orderbillingsystem.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.mystore.orderbillingsystem.entity.Invoice;
import com.mystore.orderbillingsystem.repository.InvoiceRepository;

@RestController
@RequestMapping("/invoices")
public class InvoiceController {

    @Autowired
    private InvoiceRepository invoiceRepository;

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
    public Invoice updatePaymentStatus(
            @PathVariable Long id,
            @PathVariable String status) {

        Invoice invoice = invoiceRepository
                .findById(id)
                .orElseThrow();

        invoice.setPaymentStatus(status);

        return invoiceRepository.save(invoice);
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
