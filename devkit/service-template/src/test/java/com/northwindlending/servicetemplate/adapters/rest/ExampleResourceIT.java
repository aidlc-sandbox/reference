package com.northwindlending.servicetemplate.adapters.rest;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.notNullValue;
import static org.hamcrest.Matchers.startsWith;
import static org.junit.jupiter.api.Assertions.assertTrue;

import io.quarkus.test.junit.QuarkusTest;
import io.restassured.http.ContentType;
import io.restassured.response.ExtractableResponse;
import io.restassured.response.Response;
import java.util.UUID;
import org.junit.jupiter.api.Test;

/** One integration test per REST operation, against the running application and Dev Services (DEL-006). */
@QuarkusTest
class ExampleResourceIT {

    @Test
    void shouldCreateAndReturnTheExampleWhenTheNameIsValid() {
        ExtractableResponse<Response> created = given().contentType(ContentType.JSON)
                .body("{\"name\":\"First\"}")
                .when()
                .post("/v1/examples")
                .then()
                .statusCode(201)
                .header("X-Correlation-Id", notNullValue())
                .body("name", equalTo("First"))
                .extract();
        String id = created.path("id");
        assertTrue(created.header("Location").endsWith("/v1/examples/" + id), created.header("Location"));

        given().when()
                .get("/v1/examples/{id}", id)
                .then()
                .statusCode(200)
                .body("id", equalTo(id))
                .body("name", equalTo("First"));
    }

    @Test
    void shouldKeepTheCorrelationIdWhenTheCallerSendsOne() {
        given().contentType(ContentType.JSON)
                .header("X-Correlation-Id", "c-42")
                .body("{\"name\":\"Second\"}")
                .when()
                .post("/v1/examples")
                .then()
                .statusCode(201)
                .header("X-Correlation-Id", equalTo("c-42"));
    }

    @Test
    void shouldAnswerAValidationProblemWhenTheNameIsBlank() {
        given().contentType(ContentType.JSON)
                .body("{\"name\":\"\"}")
                .when()
                .post("/v1/examples")
                .then()
                .statusCode(400)
                .contentType("application/problem+json")
                .body("type", equalTo("https://problems.northwind-lending.example/validation-failed"))
                .body("instance", equalTo("/v1/examples"))
                .body("errors[0].field", equalTo("name"));
    }

    @Test
    void shouldAnswerNotFoundProblemWhenNoExampleHasTheIdentifier() {
        given().when()
                .get("/v1/examples/{id}", UUID.randomUUID())
                .then()
                .statusCode(404)
                .contentType("application/problem+json")
                .body("type", startsWith("https://problems.northwind-lending.example/example-not-found"))
                .body("status", equalTo(404));
    }
}
