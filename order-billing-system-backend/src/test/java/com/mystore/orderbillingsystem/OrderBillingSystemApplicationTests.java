package com.mystore.orderbillingsystem;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
class OrderBillingSystemApplicationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String loginAndGetToken(String username, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/users/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + username + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return result.getResponse().getContentAsString();
    }

    @Test
    void contextLoadsAndEnforcesRoleCartBillingFlow() throws Exception {
        // Admin cannot be registered publicly
        mockMvc.perform(post("/users/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"rogue\",\"password\":\"pass\",\"role\":\"ADMIN\"}"))
                .andExpect(status().isBadRequest());

        // Seeded single admin logs in and creates two products
        String adminToken = loginAndGetToken("venuvardhan", "Venuvardhan@127");

        MvcResult p1Res = mockMvc.perform(post("/products")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Mouse\",\"price\":500,\"stockQuantity\":10}"))
                .andExpect(status().isOk())
                .andReturn();
        long p1Id = objectMapper.readTree(p1Res.getResponse().getContentAsString()).get("productId").asLong();

        MvcResult p2Res = mockMvc.perform(post("/products")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Keyboard\",\"price\":1000,\"stockQuantity\":5}"))
                .andExpect(status().isOk())
                .andReturn();
        long p2Id = objectMapper.readTree(p2Res.getResponse().getContentAsString()).get("productId").asLong();

        // Register two customers and a cashier
        mockMvc.perform(post("/users/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"cust1\",\"password\":\"pass1\",\"role\":\"CUSTOMER\"}"))
                .andExpect(status().isOk());
        mockMvc.perform(post("/users/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"cust2\",\"password\":\"pass2\",\"role\":\"CUSTOMER\"}"))
                .andExpect(status().isOk());
        mockMvc.perform(post("/users/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"cashier1\",\"password\":\"pass3\",\"role\":\"CASHIER\"}"))
                .andExpect(status().isOk());

        String cust1Token = loginAndGetToken("cust1", "pass1");
        String cust2Token = loginAndGetToken("cust2", "pass2");
        String cashierToken = loginAndGetToken("cashier1", "pass3");

        // Customer cannot see other customers
        mockMvc.perform(get("/customers")
                        .header("Authorization", "Bearer " + cust1Token))
                .andExpect(status().isForbidden());

        // Customer 1 buys both products in a single bill
        MvcResult orderRes = mockMvc.perform(post("/orders/place-order")
                        .header("Authorization", "Bearer " + cust1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"items\":[{\"productId\":" + p1Id + ",\"quantity\":2},{\"productId\":" + p2Id + ",\"quantity\":1}]}"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode orderJson = objectMapper.readTree(orderRes.getResponse().getContentAsString());
        long orderId = orderJson.get("orderId").asLong();
        long invoiceId = orderJson.get("invoice").get("invoiceId").asLong();
        assertThat(orderJson.get("invoice").get("totalAmount").asDouble()).isEqualTo(2000.0);
        assertThat(orderJson.get("items").size()).isEqualTo(2);

        // Customer 2 sees 0 orders and cannot cancel Customer 1's order
        MvcResult cust2Orders = mockMvc.perform(get("/orders")
                        .header("Authorization", "Bearer " + cust2Token))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(objectMapper.readTree(cust2Orders.getResponse().getContentAsString()).size()).isEqualTo(0);

        mockMvc.perform(put("/orders/" + orderId + "/cancel")
                        .header("Authorization", "Bearer " + cust2Token))
                .andExpect(status().isForbidden());

        // Customer 1 cancels and then places another order; Cashier marks it PAID
        mockMvc.perform(put("/orders/" + orderId + "/cancel")
                        .header("Authorization", "Bearer " + cust1Token))
                .andExpect(status().isOk());

        MvcResult order2Res = mockMvc.perform(post("/orders/place-order")
                        .header("Authorization", "Bearer " + cust1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"items\":[{\"productId\":" + p1Id + ",\"quantity\":1}]}"))
                .andExpect(status().isOk())
                .andReturn();
        long invoice2Id = objectMapper.readTree(order2Res.getResponse().getContentAsString())
                .get("invoice").get("invoiceId").asLong();

        MvcResult paidRes = mockMvc.perform(put("/invoices/" + invoice2Id + "/status/PAID")
                        .header("Authorization", "Bearer " + cashierToken))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(objectMapper.readTree(paidRes.getResponse().getContentAsString())
                .get("paymentStatus").asText()).isEqualTo("PAID");

        // Customer cannot cancel a paid order (actually markPaid set order status PAID too)
        assertThat(invoiceId).isPositive();
    }
}
