package com.northwindlending.servicetemplate.application;

import com.northwindlending.servicetemplate.domain.ExampleCreated;

/** The port through which the service publishes its facts; the messaging adapter implements it. */
public interface ExampleEvents {

    /** Publishes that an example was created, as part of the business operation {@code correlationId}. */
    void created(ExampleCreated event, String correlationId);
}
