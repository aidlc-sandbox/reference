import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';

import { DS_APPLICATION } from '../../../design-system';
import { ExampleNewPage } from './example-new.page';

async function setUp() {
  const view = await render(ExampleNewPage, {
    providers: [
      provideRouter([]),
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: DS_APPLICATION, useValue: { title: 'App template', navigation: [] } },
    ],
  });
  const router = TestBed.inject(Router);
  jest.spyOn(router, 'navigate').mockResolvedValue(true);
  return { ...view, router, http: TestBed.inject(HttpTestingController) };
}

describe('ExampleNewPage', () => {
  it('validates, creates the example and opens it', async () => {
    const { container, router, http } = await setUp();
    expect(await axe(container)).toHaveNoViolations();
    await userEvent.click(screen.getByRole('button', { name: 'Create example' }));
    expect(await screen.findByText('Enter the name.')).toBeTruthy();
    expect(await axe(container)).toHaveNoViolations();
    http.expectNone('/api/service-template/v1/examples');

    await userEvent.type(screen.getByLabelText('Name (required)'), 'Forklift');
    await userEvent.click(screen.getByRole('button', { name: 'Create example' }));
    http.expectOne('/api/service-template/v1/examples').flush({ id: 'e1', name: 'Forklift' });
    expect(router.navigate).toHaveBeenCalledWith(['/examples', 'e1']);
  });

  it('shows a failing field on the field, and any other problem in the message slot', async () => {
    const { container, fixture, http } = await setUp();
    await userEvent.type(screen.getByLabelText('Name (required)'), 'Forklift');
    await userEvent.click(screen.getByRole('button', { name: 'Create example' }));
    http.expectOne('/api/service-template/v1/examples').flush(
      {
        type: 'about:blank',
        title: 'Invalid request',
        status: 400,
        errors: [{ field: 'name', message: 'The name is taken.' }],
      },
      { status: 400, statusText: 'Bad Request' },
    );
    fixture.detectChanges();
    expect(await screen.findByText('The name is taken.')).toBeTruthy();

    await userEvent.click(screen.getByRole('button', { name: 'Create example' }));
    expect(screen.queryByRole('alert')).toBeNull();
    await userEvent.clear(screen.getByLabelText('Name (required)'));
    await userEvent.type(screen.getByLabelText('Name (required)'), 'Van');
    await userEvent.click(screen.getByRole('button', { name: 'Create example' }));
    http.expectOne('/api/service-template/v1/examples').flush('down', { status: 503, statusText: 'Unavailable' });
    expect((await screen.findByRole('alert')).textContent).toContain('Something went wrong. Try again later.');
    expect(await axe(container)).toHaveNoViolations();
  });

  it('returns without saving on Cancel', async () => {
    const { router } = await setUp();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(router.navigate).toHaveBeenCalledWith(['/']);
  });
});
