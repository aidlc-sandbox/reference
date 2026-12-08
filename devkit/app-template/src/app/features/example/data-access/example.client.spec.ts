import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

import { ProblemError } from '../../../core/problem';
import { ExampleClient, SERVICE_TEMPLATE_URL } from './example.client';

describe('ExampleClient', () => {
  let client: ExampleClient;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: SERVICE_TEMPLATE_URL, useValue: '/api' }],
    });
    client = TestBed.inject(ExampleClient);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('creates an example (service-template#createExample)', async () => {
    const created = firstValueFrom(client.createExample({ name: 'Forklift' }));
    const request = http.expectOne('/api/v1/examples');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ name: 'Forklift' });
    request.flush(
      { id: '0b6c1f2e-4a5d-4c3b-9e8f-1a2b3c4d5e6f', name: 'Forklift' },
      { status: 201, statusText: 'Created' },
    );
    expect(await created).toEqual({ id: '0b6c1f2e-4a5d-4c3b-9e8f-1a2b3c4d5e6f', name: 'Forklift' });
  });

  it('gets an example (service-template#getExample)', async () => {
    const found = firstValueFrom(client.getExample('0b6c1f2e'));
    const request = http.expectOne('/api/v1/examples/0b6c1f2e');
    expect(request.request.method).toBe('GET');
    request.flush({ id: '0b6c1f2e', name: 'Forklift' });
    expect((await found).name).toBe('Forklift');
  });

  it('turns problem details into a ProblemError', async () => {
    const found = firstValueFrom(client.getExample('missing'));
    http
      .expectOne('/api/v1/examples/missing')
      .flush(
        { type: 'https://errors.northwindlending.com/not-found', title: 'Example not found', status: 404 },
        { status: 404, statusText: 'Not Found', headers: { 'Content-Type': 'application/problem+json' } },
      );
    await expect(found).rejects.toEqual(expect.any(ProblemError));
    await expect(found).rejects.toMatchObject({ problem: { title: 'Example not found', status: 404 } });
  });

  it('serves from /api/service-template by default', async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const found = firstValueFrom(TestBed.inject(ExampleClient).getExample('a'));
    TestBed.inject(HttpTestingController)
      .expectOne('/api/service-template/v1/examples/a')
      .flush({ id: 'a', name: 'A' });
    expect((await found).id).toBe('a');
  });
});
