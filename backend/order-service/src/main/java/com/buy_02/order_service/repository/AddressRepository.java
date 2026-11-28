package com.buy_02.order_service.repository;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import com.buy_02.order_service.models.Address;

@Repository
public interface AddressRepository extends MongoRepository<Address, String> {
}
