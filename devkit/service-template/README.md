# service-template

A Quarkus microservice of Northwind Lending, created from the Devkit's service template
(TEC-006). Keep the structure, plugins and configuration of the template; record any deviation
here, with its reason.

## Build

```sh
./mvnw verify
```

One command on a clean checkout, with a container runtime and nothing else (DEL-004). It needs
the Devkit libraries `error-model` and `event-envelope` in the local Maven repository: install
them from the Reference repository with `./mvnw install` in each library's folder.

`verify` runs, in order:

1. the formatter check (COD-001); `./mvnw spotless:apply` fixes the code;
2. the unit tests (`*Test`) and the integration tests (`*IT`, `@QuarkusTest`), with PostgreSQL
   and Kafka started by Quarkus Dev Services (TEC-012, DEL-006);
3. among them, `LayerArchitectureTest`, the layer rules of COD-002 (ArchUnit), and
   `OpenApiContractIT`, which checks that `/q/openapi` offers exactly the operations of
   `src/main/contracts/openapi.yaml` (INT-001);
4. JaCoCo: line coverage of the whole module of at least 80 %, or the build fails (DEL-007).

## Layout

| Path | Holds |
| --- | --- |
| `src/main/java/.../domain` | aggregates, value objects, domain events, repository interfaces; the JDK only |
| `src/main/java/.../application` | one use case per command or query, and the ports to other systems |
| `src/main/java/.../adapters` | `rest`, `messaging`, `persistence` and `client`, implementing the ports |
| `src/main/contracts/` | the approved Contract: `openapi.yaml` and `asyncapi.yaml` |
| `src/main/resources/db/migration/` | Flyway migrations (TEC-008) |
| `deploy/` | the kustomize base and the `dev`, `test` and `prod` overlays (DEL-010) |

The `Example` classes, their table, topic and operations show each layer at work. Replace them
with the service's own and keep their tests' patterns: an error is a `DomainException` with a
stable code, answered through `error-model`; an event is sent in the envelope of
`event-envelope`, keyed by its aggregate's identifier.

## Not in this build (sandbox)

Static analysis (DEL-008), dependency vulnerability scanning (SEC-012), the container image
(DEL-009) and coverage of changed code only (DEL-007) are not part of the build. See the
Devkit's description in the Reference repository.
