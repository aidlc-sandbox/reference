package com.northwindlending.servicetemplate.adapters.rest;

import com.northwindlending.servicetemplate.application.CreateExample;
import com.northwindlending.servicetemplate.application.FindExample;
import com.northwindlending.servicetemplate.domain.Example;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.HeaderParam;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.UriInfo;
import java.util.UUID;
import org.eclipse.microprofile.openapi.annotations.Operation;
import org.eclipse.microprofile.openapi.annotations.responses.APIResponse;

/** The REST interface of the template's aggregate (INT-003, INT-004), matching {@code src/main/contracts/openapi.yaml}. */
@Path("/v1/examples")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class ExampleResource {

    /** The header that carries the identifier of the business operation (INT-007). */
    static final String CORRELATION_ID = "X-Correlation-Id";

    /** The body of a request that creates an example. */
    public record NewExample(String name) {}

    /** An example as the interface returns it. */
    public record ExampleView(UUID id, String name) {

        static ExampleView of(Example example) {
            return new ExampleView(example.id(), example.name());
        }
    }

    private final CreateExample createExample;
    private final FindExample findExample;

    ExampleResource(CreateExample createExample, FindExample findExample) {
        this.createExample = createExample;
        this.findExample = findExample;
    }

    @POST
    @Operation(operationId = "createExample", summary = "Create an example")
    @APIResponse(responseCode = "201", description = "The example was created.")
    @APIResponse(responseCode = "400", description = "The request is not valid.")
    public Response create(NewExample body, @HeaderParam(CORRELATION_ID) String correlationId, UriInfo uri) {
        String correlation = correlationId == null || correlationId.isBlank()
                ? UUID.randomUUID().toString()
                : correlationId;
        Example example = createExample.create(body == null ? null : body.name(), correlation);
        return Response.created(uri.getAbsolutePathBuilder()
                        .path(example.id().toString())
                        .build())
                .header(CORRELATION_ID, correlation)
                .entity(ExampleView.of(example))
                .build();
    }

    @GET
    @Path("/{exampleId}")
    @Operation(operationId = "getExample", summary = "Get an example")
    @APIResponse(responseCode = "200", description = "The example.")
    @APIResponse(responseCode = "404", description = "No example has the identifier.")
    public ExampleView get(@PathParam("exampleId") UUID exampleId) {
        return ExampleView.of(findExample.find(exampleId));
    }
}
