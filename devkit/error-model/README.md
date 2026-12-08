# error-model

The error response of every REST interface (INT-006, TEC-011): a problem details document of
RFC 9457, served as `application/problem+json`.

- `Problem.of(code, title, status, detail)` builds the problem of one error kind. Its `type` is
  `https://problems.northwind-lending.example/<code in kebab-case>`, stable per error code.
- `Problem.validation(detail, errors)` builds a 400 that lists each failing field.
- `withInstance(uri)` adds the path of the failed request. Empty members are left out of the
  JSON, and nothing else (no stack trace, no internal identifier) can appear in it.

The REST adapter of a service maps its `DomainException`s to a `Problem`; see
`DomainExceptionMapper` in `service-template`.

Build and install: `./mvnw install`. Coordinates: `com.northwindlending.devkit:error-model:1.0.0`.
