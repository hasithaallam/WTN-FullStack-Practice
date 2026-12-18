
package com.wipro.student_management.controller;

import com.wipro.student_management.model.Address;
import com.wipro.student_management.service.AddressService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/addresses")
public class AddressController {

    private final AddressService addressService;

    public AddressController(AddressService addressService) {
        this.addressService = addressService;
    }

    // POST: Add Address
    @PostMapping
    public ResponseEntity<Address> addAddress(@RequestBody Address address) {

        Address savedAddress = addressService.addAddress(address);

        return ResponseEntity.status(HttpStatus.CREATED).body(savedAddress);
    }

    // GET: Get All Addresses
    @GetMapping
    public ResponseEntity<List<Address>> getAllAddresses() {
        return ResponseEntity.ok(addressService.getAllAddresses());
    }

    // GET: Get Address By ID
    @GetMapping("/{id}")
    public ResponseEntity<Address> getAddressById(@PathVariable Long id) {

        Address address = addressService.getAddressById(id);

        if (address == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(address);
    }
}
