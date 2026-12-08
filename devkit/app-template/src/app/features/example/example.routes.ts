import type { Routes } from '@angular/router';

export const EXAMPLE_ROUTES: Routes = [
  { path: 'new', loadComponent: () => import('./pages/example-new.page').then((m) => m.ExampleNewPage) },
  { path: ':exampleId', loadComponent: () => import('./pages/example-detail.page').then((m) => m.ExampleDetailPage) },
];
