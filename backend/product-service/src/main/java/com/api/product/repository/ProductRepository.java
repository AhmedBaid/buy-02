package com.api.product.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.data.mongodb.repository.Update;

import com.api.product.model.Product;

/**
 * ProductRepository
 */
public interface ProductRepository extends MongoRepository<Product, String> {
    Page<Product> findByUserId(String userId, Pageable pageable);

    @Query("{ '_id': ?0, 'userId': ?1, 'quantity': { '$gte': ?2 } }")
    @Update("{ '$inc': { 'quantity': ?3 } }")
    long decrementStockIfAvailable(String id, String sellerId, long requestedQuantity, long adjustment);
}
