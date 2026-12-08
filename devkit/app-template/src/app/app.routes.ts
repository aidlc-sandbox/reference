import type { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'examples/new' },
  { path: 'examples', loadChildren: () => import('./features/example/example.routes').then((m) => m.EXAMPLE_ROUTES) },
];
