package com.mystore.orderbillingsystem.service;

import java.time.LocalDate;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mystore.orderbillingsystem.dto.OrderItemRequest;
import com.mystore.orderbillingsystem.dto.OrderRequest;
import com.mystore.orderbillingsystem.entity.Customer;
import com.mystore.orderbillingsystem.entity.Invoice;
import com.mystore.orderbillingsystem.entity.Order;
import com.mystore.orderbillingsystem.entity.OrderItem;
import com.mystore.orderbillingsystem.entity.Product;
import com.mystore.orderbillingsystem.repository.CustomerRepository;
import com.mystore.orderbillingsystem.repository.InvoiceRepository;
import com.mystore.orderbillingsystem.repository.OrderItemRepository;
import com.mystore.orderbillingsystem.repository.OrderRepository;
import com.mystore.orderbillingsystem.repository.ProductRepository;

@Service
public class PlaceOrderService {

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private OrderItemRepository orderItemRepository;

    @Autowired
    private InvoiceRepository invoiceRepository;

    private boolean isStaff(Authentication auth) {
        if (auth == null) {
            return false;
        }
        return auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN")
                        || a.getAuthority().equals("ROLE_CASHIER"));
    }

    private Customer resolveCustomerForOrder(OrderRequest request, Authentication auth) {
        if (isStaff(auth)) {
            if (request.getCustomerId() == null) {
                throw new RuntimeException("Customer is required");
            }
            return customerRepository
                    .findById(request.getCustomerId())
                    .orElseThrow(() -> new RuntimeException("Customer not found"));
        }

        String username = auth.getName();
        return customerRepository.findFirstByEmail(username)
                .or(() -> customerRepository.findFirstByName(username))
                .orElseGet(() -> {
                    Customer customer = new Customer();
                    customer.setName(username);
                    customer.setEmail(username);
                    return customerRepository.save(customer);
                });
    }

    @Transactional
    public Order placeOrder(OrderRequest request, Authentication auth) {
        if (request.getItems() == null || request.getItems().isEmpty()) {
            throw new RuntimeException("At least one order item is required");
        }

        Customer customer = resolveCustomerForOrder(request, auth);

        Order order = new Order();
        order.setOrderDate(LocalDate.now());
        order.setStatus("PENDING");
        order.setCustomer(customer);
        order.setUsername(isStaff(auth) && customer.getEmail() != null && !customer.getEmail().isBlank()
                ? customer.getEmail()
                : auth.getName());

        order = orderRepository.save(order);

        Double totalAmount = 0.0;
        java.util.List<OrderItem> savedItems = new java.util.ArrayList<>();

        for (OrderItemRequest itemRequest : request.getItems()) {
            if (itemRequest.getQuantity() == null || itemRequest.getQuantity() <= 0) {
                throw new RuntimeException("Quantity must be greater than 0");
            }

            Product product = productRepository
                    .findById(itemRequest.getProductId())
                    .orElseThrow(() -> new RuntimeException("Product not found"));

            if (product.getStockQuantity() < itemRequest.getQuantity()) {
                throw new RuntimeException(
                        "Not enough stock for product: " + product.getName());
            }

            OrderItem orderItem = new OrderItem();
            orderItem.setOrder(order);
            orderItem.setProduct(product);
            orderItem.setQuantity(itemRequest.getQuantity());
            savedItems.add(orderItemRepository.save(orderItem));

            totalAmount += product.getPrice() * itemRequest.getQuantity();

            product.setStockQuantity(product.getStockQuantity() - itemRequest.getQuantity());
            productRepository.save(product);
        }

        Invoice invoice = new Invoice();
        invoice.setOrder(order);
        invoice.setTotalAmount(totalAmount);
        invoice.setPaymentStatus("PENDING");
        invoice = invoiceRepository.save(invoice);

        order.setItems(savedItems);
        order.setInvoice(invoice);
        return order;
    }

    @Transactional
    public Order cancelOrder(Long orderId, Authentication auth) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));

        if (!isStaff(auth) && !auth.getName().equals(order.getUsername())) {
            throw new AccessDeniedException("You can only cancel your own orders");
        }

        if ("CANCELLED".equalsIgnoreCase(order.getStatus())) {
            throw new RuntimeException("Order is already cancelled");
        }

        Invoice invoice = invoiceRepository.findByOrder(order).orElse(null);
        if (invoice != null) {
            if ("PAID".equalsIgnoreCase(invoice.getPaymentStatus())) {
                throw new RuntimeException("Paid orders cannot be cancelled");
            }
            invoice.setPaymentStatus("CANCELLED");
            invoiceRepository.save(invoice);
        }

        List<OrderItem> items = orderItemRepository.findByOrder(order);
        for (OrderItem item : items) {
            Product product = item.getProduct();
            if (product != null && item.getQuantity() != null) {
                product.setStockQuantity(product.getStockQuantity() + item.getQuantity());
                productRepository.save(product);
            }
        }

        order.setStatus("CANCELLED");
        return orderRepository.save(order);
    }
}
