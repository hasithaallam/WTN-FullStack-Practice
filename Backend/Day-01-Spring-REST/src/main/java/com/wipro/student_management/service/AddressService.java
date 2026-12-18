
package com.wipro.student_management.service;

import com.wipro.student_management.model.Address;
import com.wipro.student_management.repository.AddressRepository;

import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class AddressService {

    private final AddressRepository addressRepository;

    public AddressService(AddressRepository addressRepository) {
        this.addressRepository = addressRepository;
    }

    // Add Address
    public Address addAddress(Address address) {
        address.setAddressId(null);
        return addressRepository.save(address);
    }

    // Get All Addresses
    public List<Address> getAllAddresses() {
        return addressRepository.findAll();
    }

    // Get Address By ID
    public Address getAddressById(Long id) {
        return addressRepository.findById(id).orElse(null);
    }
}
