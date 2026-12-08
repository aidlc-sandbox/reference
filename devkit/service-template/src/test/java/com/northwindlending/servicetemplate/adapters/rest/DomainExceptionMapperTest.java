package com.northwindlending.servicetemplate.adapters.rest;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.northwindlending.devkit.errormodel.FieldError;
import com.northwindlending.devkit.errormodel.Problem;
import com.northwindlending.servicetemplate.domain.DomainException;
import com.northwindlending.servicetemplate.domain.InvalidValueException;
import com.northwindlending.servicetemplate.domain.NotFoundException;
import java.util.List;
import org.junit.jupiter.api.Test;

class DomainExceptionMapperTest {

    static class LimitExceeded extends DomainException {
        LimitExceeded() {
            super("LIMIT_EXCEEDED", "The limit is exceeded.");
        }
    }

    static class AssetNotFound extends NotFoundException {
        AssetNotFound() {
            super("ASSET_NOT_FOUND", "No asset has the identifier 7.");
        }
    }

    static class InvalidLife extends InvalidValueException {
        InvalidLife() {
            super("LIFE_INVALID", "usefulLife", "The useful life is not positive.");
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

    @Test
    void shouldAnswer404WithTheErrorCodeWhenSomethingIsNotFound() {
        Problem problem = DomainExceptionMapper.problemOf(new AssetNotFound());

        assertEquals(404, problem.status());
        assertEquals(
                "https://problems.northwind-lending.example/asset-not-found",
                problem.type().toString());
        assertEquals("No asset has the identifier 7.", problem.detail());
    }

    @Test
    void shouldAnswer400NamingTheFailingFieldWhenAValueIsInvalid() {
        Problem problem = DomainExceptionMapper.problemOf(new InvalidLife());
        FieldError error = new FieldError("usefulLife", "The useful life is not positive.");

        assertEquals(400, problem.status());
        assertEquals(List.of(error), problem.errors());
    }
}
