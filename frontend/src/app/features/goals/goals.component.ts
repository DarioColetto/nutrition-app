import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatRadioModule } from '@angular/material/radio';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { GoalsService } from '../../core/services/goals.service';
import { GoalResponse, GoalSuggested, MacroSplit } from '../../core/models/nutrition.model';

@Component({
  selector: 'app-goals',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatRadioModule,
    MatProgressSpinnerModule,
  ],
  template: `
    <h1 class="section-title">Objetivos nutricionales</h1>

    @if (loading()) {
      <div class="center"><mat-progress-spinner diameter="32" mode="indeterminate" /></div>
    } @else {
      <form [formGroup]="form" (ngSubmit)="save()">
        <mat-card>
          <mat-card-header>
            <mat-card-title>Tipo de objetivo</mat-card-title>
          </mat-card-header>
          <mat-card-content>
            <mat-radio-group formControlName="type" class="goal-type">
              <mat-radio-button value="lose">
                <mat-icon>trending_down</mat-icon>
                Bajar de peso
              </mat-radio-button>
              <mat-radio-button value="maintain">
                <mat-icon>trending_flat</mat-icon>
                Mantener peso
              </mat-radio-button>
              <mat-radio-button value="gain">
                <mat-icon>trending_up</mat-icon>
                Subir de peso
              </mat-radio-button>
            </mat-radio-group>
            <div class="row">
              <mat-form-field appearance="outline">
                <mat-label>Peso objetivo (kg)</mat-label>
                <input matInput type="number" formControlName="targetWeightKg" />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Ritmo (kg / semana)</mat-label>
                <input matInput type="number" step="0.1" formControlName="weeklyRateKg" />
                <mat-hint>Negativo para perder, positivo para ganar.</mat-hint>
              </mat-form-field>
            </div>
          </mat-card-content>
        </mat-card>

        <mat-card>
          <mat-card-header>
            <mat-card-title>Calorías diarias</mat-card-title>
            @if (suggested()) {
              <mat-card-subtitle>
                Sugerido a partir de tu perfil: <strong>{{ suggested()!.targetCalories }}</strong>
                kcal · BMR {{ suggested()!.bmr }} · TDEE {{ suggested()!.tdee }}
              </mat-card-subtitle>
            } @else {
              <mat-card-subtitle class="muted">
                Completá tu perfil (peso, altura, edad) para ver el cálculo automático.
              </mat-card-subtitle>
            }
          </mat-card-header>
          <mat-card-content>
            <mat-form-field appearance="outline" class="full-bleed">
              <mat-label>Calorías diarias</mat-label>
              <input matInput type="number" formControlName="targetCalories" />
              <mat-hint>Dejá vacío para usar el valor sugerido.</mat-hint>
            </mat-form-field>
          </mat-card-content>
        </mat-card>

        <mat-card>
          <mat-card-header>
            <mat-card-title>Reparto de macros (%)</mat-card-title>
            <mat-card-subtitle>
              Total actual: <strong>{{ macroTotal() }}%</strong>
              @if (macroTotal() !== 100) {
                <span class="warn">— debe sumar 100%</span>
              }
            </mat-card-subtitle>
          </mat-card-header>
          <mat-card-content formGroupName="macroSplit">
            <div class="row">
              <mat-form-field appearance="outline">
                <mat-label>Proteínas %</mat-label>
                <input matInput type="number" formControlName="proteinPct" min="0" max="100" />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Carbos %</mat-label>
                <input matInput type="number" formControlName="carbsPct" min="0" max="100" />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Grasas %</mat-label>
                <input matInput type="number" formControlName="fatPct" min="0" max="100" />
              </mat-form-field>
            </div>
            <div class="macro-grams">
              <div>
                <strong>Proteínas:</strong> {{ macroGrams().proteinG }} g
                <small class="muted">(4 kcal/g)</small>
              </div>
              <div>
                <strong>Carbohidratos:</strong> {{ macroGrams().carbsG }} g
                <small class="muted">(4 kcal/g)</small>
              </div>
              <div>
                <strong>Grasas:</strong> {{ macroGrams().fatG }} g
                <small class="muted">(9 kcal/g)</small>
              </div>
            </div>
          </mat-card-content>
        </mat-card>

        <div class="actions">
          <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid">
            <mat-icon>save</mat-icon>
            Guardar objetivos
          </button>
        </div>
      </form>
    }
  `,
  styles: [
    `
      .goal-type {
        display: flex;
        gap: 16px;
        flex-wrap: wrap;
        margin-bottom: 16px;
      }
      .goal-type mat-icon {
        vertical-align: middle;
      }
      .row {
        display: flex;
        gap: 12px;
        flex-wrap: wrap;
      }
      .row mat-form-field {
        flex: 1;
        min-width: 160px;
      }
      .macro-grams {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
        gap: 8px;
        margin-top: 8px;
      }
      .actions {
        display: flex;
        justify-content: flex-end;
        margin-top: 8px;
      }
      .warn {
        color: var(--mat-sys-error);
        margin-left: 8px;
      }
      .muted {
        color: var(--mat-sys-on-surface-variant);
      }
      .center {
        display: grid;
        place-items: center;
        padding: 64px;
      }
    `,
  ],
})
export class GoalsComponent {
  private readonly fb = inject(FormBuilder);
  private readonly goalsSrv = inject(GoalsService);
  private readonly snack = inject(MatSnackBar);

  readonly loading = signal(true);
  readonly suggested = signal<GoalSuggested | null>(null);

  readonly form = this.fb.nonNullable.group({
    type: ['maintain' as 'lose' | 'maintain' | 'gain', Validators.required],
    targetCalories: [null as number | null],
    targetWeightKg: [null as number | null],
    weeklyRateKg: [0],
    macroSplit: this.fb.nonNullable.group({
      proteinPct: [30, [Validators.required, Validators.min(0), Validators.max(100)]],
      carbsPct: [40, [Validators.required, Validators.min(0), Validators.max(100)]],
      fatPct: [30, [Validators.required, Validators.min(0), Validators.max(100)]],
    }),
  });

  readonly macroSplitValue = signal<MacroSplit>({ proteinPct: 30, carbsPct: 40, fatPct: 30 });
  readonly caloriesValue = signal<number>(2000);

  readonly macroTotal = computed(() => {
    const v = this.macroSplitValue();
    return Math.round(v.proteinPct + v.carbsPct + v.fatPct);
  });

  readonly macroGrams = computed(() => {
    const cal = this.caloriesValue();
    const v = this.macroSplitValue();
    return {
      proteinG: Math.round((cal * (v.proteinPct / 100)) / 4),
      carbsG: Math.round((cal * (v.carbsPct / 100)) / 4),
      fatG: Math.round((cal * (v.fatPct / 100)) / 9),
    };
  });

  constructor() {
    this.goalsSrv.get().subscribe(({ goal, suggested }) => {
      this.suggested.set(suggested);
      this.form.patchValue({
        type: goal.type,
        targetCalories: goal.targetCalories ?? null,
        targetWeightKg: goal.targetWeightKg ?? null,
        weeklyRateKg: goal.weeklyRateKg ?? 0,
        macroSplit: goal.macroSplit,
      });
      this.macroSplitValue.set(goal.macroSplit);
      this.caloriesValue.set(goal.targetCalories ?? suggested?.targetCalories ?? 2000);
      this.loading.set(false);
    });

    this.form.controls.macroSplit.valueChanges.subscribe((v) => {
      this.macroSplitValue.set({
        proteinPct: Number(v.proteinPct ?? 0),
        carbsPct: Number(v.carbsPct ?? 0),
        fatPct: Number(v.fatPct ?? 0),
      });
    });
    this.form.controls.targetCalories.valueChanges.subscribe((v) => {
      this.caloriesValue.set(v ?? this.suggested()?.targetCalories ?? 2000);
    });
  }

  save() {
    if (this.macroTotal() !== 100) {
      this.snack.open('El reparto de macros debe sumar 100%', 'Cerrar', { duration: 3000 });
      return;
    }
    const value = this.form.getRawValue();
    const payload: Partial<GoalResponse['goal']> = {
      type: value.type,
      macroSplit: value.macroSplit,
      weeklyRateKg: value.weeklyRateKg ?? 0,
    };
    if (value.targetCalories != null) payload.targetCalories = Number(value.targetCalories);
    if (value.targetWeightKg != null) payload.targetWeightKg = Number(value.targetWeightKg);

    this.goalsSrv.update(payload).subscribe({
      next: (res) => {
        this.suggested.set(res.suggested);
        this.snack.open('Objetivos actualizados ✓', 'Cerrar', { duration: 2500 });
      },
    });
  }
}
