import { HttpClient } from '@angular/common/http';
import { Injectable, InjectionToken, inject } from '@angular/core';
import { type Observable, catchError, throwError } from 'rxjs';

import { toProblemError } from '../../../core/problem';
import type { components, operations } from '../../../api/service-template.api';

export type Example = components['schemas']['Example'];
export type NewExample = components['schemas']['NewExample'];

/** Where the service-template API is served from: a reverse proxy path, or a full URL. */
export const SERVICE_TEMPLATE_URL = new InjectionToken<string>('SERVICE_TEMPLATE_URL', {
  factory: () => '/api/service-template',
});

/**
 * The typed client of the service-template API (FCO-010). Request and response types are
 * generated from the Contract copy in `contracts/service-template/openapi.yaml` into
 * `src/app/api/service-template.api.ts` (`npm run client`, run first by build, lint and test);
 * every failure becomes a `ProblemError`.
 */
@Injectable({ providedIn: 'root' })
export class ExampleClient {
  private readonly http = inject(HttpClient);
  private readonly url = inject(SERVICE_TEMPLATE_URL);

  /** `service-template#createExample` */
  createExample(body: NewExample): Observable<Example> {
    type Created = operations['createExample']['responses']['201']['content']['application/json'];
    return this.http
      .post<Created>(`${this.url}/v1/examples`, body)
      .pipe(catchError((e) => throwError(() => toProblemError(e))));
  }

  /** `service-template#getExample` */
  getExample(exampleId: string): Observable<Example> {
    type Found = operations['getExample']['responses']['200']['content']['application/json'];
    return this.http
      .get<Found>(`${this.url}/v1/examples/${encodeURIComponent(exampleId)}`)
      .pipe(catchError((e) => throwError(() => toProblemError(e))));
  }
}
