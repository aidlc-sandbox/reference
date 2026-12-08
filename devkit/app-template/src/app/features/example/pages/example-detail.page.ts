import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, combineLatest, map, of, startWith, switchMap } from 'rxjs';

import { DsButtonComponent, DsPageLayoutComponent } from '../../../design-system';
import type { ProblemError } from '../../../core/problem';
import { type Example, ExampleClient } from '../data-access/example.client';

type Load = { state: 'loading' } | { state: 'loaded'; example: Example } | { state: 'failed'; title: string };

/** Shows one example: the detail pattern (design system 5.2). */
@Component({
  selector: 'app-example-detail',
  imports: [DsPageLayoutComponent, DsButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './example-detail.page.html',
})
export class ExampleDetailPage {
  private readonly client = inject(ExampleClient);

  /** The route parameter (`withComponentInputBinding`). */
  readonly exampleId = input.required<string>();
  private readonly attempt = signal(0);

  protected readonly load = toSignal(
    combineLatest([toObservable(this.exampleId), toObservable(this.attempt)]).pipe(
      switchMap(([id]) =>
        this.client.getExample(id).pipe(
          map((example): Load => ({ state: 'loaded', example })),
          catchError((error: ProblemError) => of<Load>({ state: 'failed', title: error.problem.title })),
          startWith<Load>({ state: 'loading' }),
        ),
      ),
    ),
    { initialValue: { state: 'loading' } as Load },
  );

  protected readonly example = computed(() => {
    const load = this.load();
    return load.state === 'loaded' ? load.example : null;
  });
  protected readonly failure = computed(() => {
    const load = this.load();
    return load.state === 'failed' ? load.title : null;
  });
  protected readonly pageTitle = computed(() => this.example()?.name ?? $localize`:@@example.detail.title:Example`);

  protected retry(): void {
    this.attempt.update((n) => n + 1);
  }
}
