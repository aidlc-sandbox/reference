# Devkit

The company's libraries and project templates: what Target code is built with and what Target
repositories are created from. The Standards name them (TEC-006, TEC-011); the Product reads
the list from [index.yaml](index.yaml), and the repository manifest of a Run chooses its
scaffolders there.

| Entry | Kind | What it is |
| --- | --- | --- |
| [error-model](error-model/) | library | The error response of every REST interface: RFC 9457 problem details, a stable `type` URI per error code, failing fields for validation errors (INT-006) |
| [event-envelope](event-envelope/) | library | The envelope of every Kafka message value, with its seven fields, and the codec that writes and reads it (INT-010) |
| [service-template](service-template/) | scaffolder | The model Quarkus microservice. `./mvnw verify` runs the formatter, the ArchUnit layer test, the tests on Dev Services and JaCoCo at 80 % line coverage of the whole module. It carries the OpenAPI match test and the kustomize base with `dev`, `test` and `prod` overlays |

## Using it

- **Libraries** are not published to a Maven repository. Install them locally before building
  a service: `./mvnw install` in `error-model/`, then in `event-envelope/`. Their version is
  `1.0.0`; `service-template` depends on that version.
- **A new service** is the template copied and renamed from its Target identifier:

  ```sh
  node devkit/service-template/rename.ts depreciation-service ../depreciation-service
  ```

  The script needs Node.js 24 and nothing else. It replaces `service-template` with the
  identifier everywhere (artifact, application, image and Kubernetes names, database), moves
  the base package to `com.northwindlending.<identifier without hyphens>`, sorts the Java
  imports again for the formatter, and leaves itself and `target/` behind.

## Declared sandbox deviations

The Devkit of the sandbox leaves out four parts of the quality bar that the Standards ask for.
Nothing in a service's build runs them, and no check stands in for them:

1. **Static analysis** (DEL-008, and the complexity limits of COD-013).
2. **Dependency vulnerability scanning** (SEC-012).
3. **The container image build** (DEL-009). The kustomize descriptors name an image that is
   never built.
4. **Coverage of changed code only** (DEL-007). The build enforces 80 % line coverage of the
   whole module instead.

## Checks

The `devkit` workflow builds and installs both libraries, runs `./mvnw verify` and
`kustomize build` on every overlay of the template and of a service renamed from it, and runs
three probes that must make `./mvnw verify` fail: unformatted code, a domain class that imports
a framework type, and code no test covers. The `index` workflow runs the rename script's unit
tests.
