package com.northwindlending.servicetemplate.application;

import com.northwindlending.servicetemplate.domain.Example;
import com.northwindlending.servicetemplate.domain.ExampleNotFoundException;
import com.northwindlending.servicetemplate.domain.ExampleRepository;
import jakarta.enterprise.context.ApplicationScoped;
import java.util.UUID;

/** The query that returns one example. */
@ApplicationScoped
public class FindExample {

    private final ExampleRepository examples;

    /** Creates the query over its repository. */
    public FindExample(ExampleRepository examples) {
        this.examples = examples;
    }

    /**
     * Returns the example with this identifier.
     *
     * @throws ExampleNotFoundException when there is none
     */
    public Example find(UUID id) {
        return examples.find(id).orElseThrow(() -> new ExampleNotFoundException(id));
    }
}
