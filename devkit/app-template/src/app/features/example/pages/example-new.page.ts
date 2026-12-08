import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';

import { DsButtonComponent, DsFormFieldComponent, DsPageLayoutComponent } from '../../../design-system';
import type { ProblemError } from '../../../core/problem';
import { ExampleClient } from '../data-access/example.client';

/** Creates an example: the form pattern (design system 5.3). */
@Component({
  selector: 'app-example-new',
  imports: [ReactiveFormsModule, DsPageLayoutComponent, DsFormFieldComponent, DsButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './example-new.page.html',
})
export class ExampleNewPage {
  private readonly client = inject(ExampleClient);
  private readonly router = inject(Router);

  protected readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(100)] }),
  });
  protected readonly saving = signal(false);
  protected readonly failure = signal<string | null>(null);

  protected submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving()) return;
    this.saving.set(true);
    this.failure.set(null);
    this.client.createExample(this.form.getRawValue()).subscribe({
      next: (example) => void this.router.navigate(['/examples', example.id]),
      error: (error: ProblemError) => this.showProblem(error),
    });
  }

  protected cancel(): void {
    void this.router.navigate(['/']);
  }

  private showProblem(error: ProblemError): void {
    this.saving.set(false);
    const fields = error.problem.errors ?? [];
    for (const { field, message } of fields) this.form.get(field)?.setErrors({ server: message });
    if (fields.length === 0) this.failure.set(error.problem.title);
  }
}
