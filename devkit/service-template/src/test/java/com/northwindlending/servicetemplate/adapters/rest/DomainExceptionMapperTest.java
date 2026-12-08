package com.northwindlending.servicetemplate.adapters.rest;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.northwindlending.devkit.errormodel.Problem;
import com.northwindlending.servicetemplate.domain.DomainException;
import org.junit.jupiter.api.Test;

class DomainExceptionMapperTest {

    static class LimitExceeded extends DomainException {
        LimitExceeded() {
            super("LIMIT_EXCEEDED", "The limit is exceeded.");
        }
    }

    @Test
    void shouldAnswer422WithTheErrorCodeWhenARuleHasNoMappingOfItsOwn() {
        Problem problem = DomainExceptionMapper.problemOf(new LimitExceeded());

        assertEquals(422, problem.status());
        assertEquals(
                "https://problems.northwind-lending.example/limit-exceeded",
                problem.type().toString());
        assertEquals("The limit is exceeded.", problem.detail());
    }
}
