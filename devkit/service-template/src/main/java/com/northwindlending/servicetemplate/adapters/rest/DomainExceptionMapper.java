package com.northwindlending.servicetemplate.adapters.rest;

import com.northwindlending.devkit.errormodel.FieldError;
import com.northwindlending.devkit.errormodel.Problem;
import com.northwindlending.servicetemplate.domain.DomainException;
import com.northwindlending.servicetemplate.domain.ExampleNotFoundException;
import com.northwindlending.servicetemplate.domain.InvalidExampleException;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.UriInfo;
import jakarta.ws.rs.ext.ExceptionMapper;
import jakarta.ws.rs.ext.Provider;
import java.net.URI;
import java.util.List;

/** Turns every business rule violation into a problem details response of {@code error-model} (INT-006, COD-010). */
@Provider
public class DomainExceptionMapper implements ExceptionMapper<DomainException> {

    @Context
    UriInfo uri;

    @Override
    public Response toResponse(DomainException exception) {
        Problem problem =
                problemOf(exception).withInstance(URI.create(uri.getRequestUri().getRawPath()));
        return Response.status(problem.status())
                .type(Problem.MEDIA_TYPE)
                .entity(problem)
                .build();
    }

    static Problem problemOf(DomainException exception) {
        if (exception instanceof InvalidExampleException invalid) {
            return Problem.validation(
                    "The request is not valid.", List.of(new FieldError(invalid.field(), invalid.getMessage())));
        }
        if (exception instanceof ExampleNotFoundException) {
            return Problem.of(exception.code(), "Example not found", 404, exception.getMessage());
        }
        return Problem.of(exception.code(), "Business rule violated", 422, exception.getMessage());
    }
}
