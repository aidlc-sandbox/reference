package com.northwindlending.servicetemplate.adapters.persistence;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.northwindlending.servicetemplate.domain.Example;
import io.quarkus.test.TestTransaction;
import io.quarkus.test.junit.QuarkusTest;
import jakarta.inject.Inject;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

/** The repository against PostgreSQL from Dev Services, with the schema of the Flyway migrations (DEL-006). */
@QuarkusTest
class JpaExampleRepositoryIT {

    @Inject
    JpaExampleRepository repository;

    @Test
    @TestTransaction
    void shouldFindTheExampleWhenItWasAdded() {
        Example example = Example.create("Stored");

        repository.add(example);

        assertEquals(Optional.of(example), repository.find(example.id()));
    }

    @Test
    @TestTransaction
    void shouldFindNothingWhenNoExampleHasTheIdentifier() {
        assertTrue(repository.find(UUID.randomUUID()).isEmpty());
    }
}
