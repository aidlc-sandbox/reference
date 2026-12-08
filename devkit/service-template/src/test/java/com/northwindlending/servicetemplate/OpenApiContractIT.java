package com.northwindlending.servicetemplate;

import static io.restassured.RestAssured.given;
import static org.junit.jupiter.api.Assertions.assertEquals;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.dataformat.yaml.YAMLFactory;
import io.quarkus.test.junit.QuarkusTest;
import java.io.IOException;
import java.nio.file.Path;
import java.util.List;
import java.util.Locale;
import java.util.SortedSet;
import java.util.TreeSet;
import org.junit.jupiter.api.Test;

/**
 * The OpenAPI match (INT-001): the document the running service serves at {@code /q/openapi} offers exactly the
 * operations of the approved Contract in {@code src/main/contracts/openapi.yaml}, each with the same path, method,
 * {@code operationId} and response status codes. Declare each response with {@code @APIResponse} to match it.
 */
@QuarkusTest
class OpenApiContractIT {

    private static final Path CONTRACT = Path.of("src/main/contracts/openapi.yaml");
    private static final List<String> METHODS =
            List.of("get", "put", "post", "delete", "options", "head", "patch", "trace");

    @Test
    void shouldServeExactlyTheOperationsOfTheContract() throws IOException {
        JsonNode contract = new ObjectMapper(new YAMLFactory()).readTree(CONTRACT.toFile());
        String served = given().queryParam("format", "json")
                .when()
                .get("/q/openapi")
                .then()
                .statusCode(200)
                .extract()
                .asString();

        assertEquals(operations(contract), operations(new ObjectMapper().readTree(served)));
    }

    private static SortedSet<String> operations(JsonNode document) {
        SortedSet<String> operations = new TreeSet<>();
        document.path("paths").properties().forEach(path -> {
            for (String method : METHODS) {
                JsonNode operation = path.getValue().path(method);
                if (operation.isMissingNode()) {
                    continue;
                }
                SortedSet<String> statuses = new TreeSet<>();
                operation.path("responses").fieldNames().forEachRemaining(statuses::add);
                operations.add(method.toUpperCase(Locale.ROOT) + " " + path.getKey() + " "
                        + operation.path("operationId").asText() + " " + statuses);
            }
        });
        return operations;
    }
}
