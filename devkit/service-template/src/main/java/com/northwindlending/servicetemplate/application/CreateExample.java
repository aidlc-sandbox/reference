package com.northwindlending.servicetemplate.application;

import com.northwindlending.servicetemplate.domain.Example;
import com.northwindlending.servicetemplate.domain.ExampleCreated;
import com.northwindlending.servicetemplate.domain.ExampleRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.transaction.Transactional;
import java.util.Objects;

/** The use case that creates an example and publishes the fact (one class per command, COD-002). */
@ApplicationScoped
public class CreateExample {

    private final ExampleRepository examples;
    private final ExampleEvents events;

    /** Creates the use case over its repository and its event port. */
    public CreateExample(ExampleRepository examples, ExampleEvents events) {
        this.examples = examples;
        this.events = events;
    }

    /** Creates the example named {@code name} within the business operation {@code correlationId}. */
    @Transactional
    public Example create(String name, String correlationId) {
        Objects.requireNonNull(correlationId, "correlationId");
        Example example = Example.create(name);
        examples.add(example);
        events.created(ExampleCreated.of(example), correlationId);
        return example;
    }
}
