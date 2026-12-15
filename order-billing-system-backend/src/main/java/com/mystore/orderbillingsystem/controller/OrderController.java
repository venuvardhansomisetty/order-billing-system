package com.mystore.orderbillingsystem.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.mystore.orderbillingsystem.dto.OrderRequest;
import com.mystore.orderbillingsystem.entity.Order;
import com.mystore.orderbillingsystem.repository.OrderRepository;
import com.mystore.orderbillingsystem.service.PlaceOrderService;

@RestController
@RequestMapping("/orders")
public class OrderController {

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private PlaceOrderService placeOrderService;

    private boolean isStaff(Authentication auth) {
        return auth != null && auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN")
                        || a.getAuthority().equals("ROLE_CASHIER"));
    }

    @GetMapping
    public List<Order> getAllOrders(Authentication auth) {
        if (isStaff(auth)) {
            return orderRepository.findAll();
        }
        return orderRepository.findByUsername(auth.getName());
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'CASHIER')")
    public Order createOrder(@RequestBody Order order) {
        return orderRepository.save(order);
    }

    @PostMapping("/place-order")
    public Order placeOrder(@RequestBody OrderRequest request, Authentication auth) {
        return placeOrderService.placeOrder(request, auth);
    }

    @PutMapping("/{id}/cancel")
    public Order cancelOrder(@PathVariable Long id, Authentication auth) {
        return placeOrderService.cancelOrder(id, auth);
    }

    @GetMapping("/{id}")
    public Order getOrderById(@PathVariable Long id, Authentication auth) {
        Order order = orderRepository.findById(id).orElseThrow();
        if (!isStaff(auth) && !auth.getName().equals(order.getUsername())) {
            throw new AccessDeniedException("You can only view your own orders");
        }
        return order;
    }
}
