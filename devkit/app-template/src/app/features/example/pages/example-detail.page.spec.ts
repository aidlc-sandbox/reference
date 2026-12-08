import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';

import { DS_APPLICATION } from '../../../design-system';
import { ExampleDetailPage } from './example-detail.page';

async function setUp() {
  const view = await render(ExampleDetailPage, {
    inputs: { exampleId: 'e1' },
    providers: [
      provideRouter([]),
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: DS_APPLICATION, useValue: { title: 'App template', navigation: [] } },
    ],
  });
  return { ...view, http: TestBed.inject(HttpTestingController) };
}

describe('ExampleDetailPage', () => {
  it('shows the example once loaded', async () => {
    const { container, fixture, http } = await setUp();
    expect(screen.getByRole('status').textContent).toContain('Loading');
    expect(await axe(container)).toHaveNoViolations();
    http.expectOne('/api/service-template/v1/examples/e1').flush({ id: 'e1', name: 'Forklift' });
    fixture.detectChanges();
    expect(await screen.findByRole('heading', { level: 1, name: 'Forklift' })).toBeTruthy();
    expect(screen.getByText('e1')).toBeTruthy();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows the problem and loads again on Retry', async () => {
    const { container, fixture, http } = await setUp();
    http
      .expectOne('/api/service-template/v1/examples/e1')
      .flush(
        { type: 'about:blank', title: 'Example not found', status: 404 },
        { status: 404, statusText: 'Not Found' },
      );
    fixture.detectChanges();
    expect(await screen.findByRole('heading', { level: 2, name: 'Example not found' })).toBeTruthy();
    expect(await axe(container)).toHaveNoViolations();
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    http.expectOne('/api/service-template/v1/examples/e1').flush({ id: 'e1', name: 'Forklift' });
    fixture.detectChanges();
    expect(await screen.findByRole('heading', { level: 1, name: 'Forklift' })).toBeTruthy();
  });
});
