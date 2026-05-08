import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { DiaryService } from '../../core/services/diary.service';
import { GoalsService } from '../../core/services/goals.service';
import {
  DiaryDayResponse,
  GoalResponse,
  MEALS,
} from '../../core/models/nutrition.model';
import { MacroSummaryComponent } from '../../shared/components/macro-summary.component';
import { toIsoDate } from '../../shared/utils/date.util';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MacroSummaryComponent,
  ],
  template: `
    <h1 class="section-title">Resumen de hoy</h1>

    @if (loading()) {
      <div class="center"><mat-progress-spinner diameter="32" mode="indeterminate" /></div>
    } @else {
      <div class="grid">
        <mat-card class="hero">
          <mat-card-content>
            <h2>Calorías</h2>
            <div class="kcal">
              <span class="kcal__current">{{ totals().calories | number: '1.0-0' }}</span>
              <span class="kcal__target">/ {{ targetCalories() }} kcal</span>
            </div>
            <p class="hint">
              {{ remaining() }} kcal restantes —
              <a routerLink="/diary">ir al diario</a>
            </p>
          </mat-card-content>
        </mat-card>

        <mat-card>
          <mat-card-header>
            <mat-card-title>Macros vs objetivos</mat-card-title>
          </mat-card-header>
          <mat-card-content>
            <app-macro-summary [nutrients]="totals()" [targets]="targets()" />
          </mat-card-content>
        </mat-card>

        <mat-card>
          <mat-card-header>
            <mat-card-title>Comidas</mat-card-title>
          </mat-card-header>
          <mat-card-content>
            @for (meal of meals; track meal.key) {
              <div class="meal">
                <mat-icon>{{ meal.icon }}</mat-icon>
                <div class="meal__info">
                  <strong>{{ meal.label }}</strong>
                  <span>
                    {{ perMeal()[meal.key].calories | number: '1.0-0' }} kcal —
                    {{ diary()?.meals?.[meal.key]?.length ?? 0 }} alimentos
                  </span>
                </div>
              </div>
            }
            <div class="actions">
              <a mat-stroked-button color="primary" routerLink="/diary">
                <mat-icon>add</mat-icon>
                Registrar comida
              </a>
            </div>
          </mat-card-content>
        </mat-card>

        <mat-card>
          <mat-card-header>
            <mat-card-title>Objetivo activo</mat-card-title>
          </mat-card-header>
          <mat-card-content>
            <p>
              <mat-icon>flag</mat-icon>
              {{ goalLabel() }}
            </p>
            @if (goal()?.suggested) {
              <p class="muted">
                BMR {{ goal()!.suggested!.bmr }} kcal · TDEE {{ goal()!.suggested!.tdee }} kcal
              </p>
            }
            <a mat-button color="primary" routerLink="/goals">Editar</a>
          </mat-card-content>
        </mat-card>
      </div>
    }
  `,
  styles: [
    `
      .grid {
        display: grid;
        gap: 16px;
        grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      }
      .hero .kcal {
        font-size: 2rem;
        font-weight: 500;
      }
      .kcal__target {
        font-size: 1rem;
        color: var(--mat-sys-on-surface-variant);
        margin-left: 8px;
      }
      .hint {
        margin-top: 4px;
        color: var(--mat-sys-on-surface-variant);
      }
      .meal {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 8px 0;
        border-bottom: 1px solid var(--mat-sys-outline-variant);
      }
      .meal:last-of-type {
        border-bottom: none;
      }
      .meal__info {
        display: flex;
        flex-direction: column;
        font-size: 0.92rem;
      }
      .actions {
        margin-top: 12px;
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
export class DashboardComponent {
  private readonly diarySrv = inject(DiaryService);
  private readonly goalsSrv = inject(GoalsService);

  readonly meals = MEALS;
  readonly loading = signal(true);
  readonly diary = signal<DiaryDayResponse | null>(null);
  readonly goal = signal<GoalResponse | null>(null);

  readonly totals = computed(
    () =>
      this.diary()?.totals ?? {
        calories: 0,
        proteinG: 0,
        carbsG: 0,
        fatG: 0,
      },
  );

  readonly perMeal = computed(
    () =>
      this.diary()?.perMeal ?? {
        breakfast: { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 },
        lunch: { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 },
        dinner: { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 },
        snack: { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 },
      },
  );

  readonly targetCalories = computed(
    () => this.goal()?.suggested?.targetCalories ?? this.goal()?.goal?.targetCalories ?? 2000,
  );

  readonly targets = computed(() => {
    const s = this.goal()?.suggested;
    return s
      ? {
          calories: s.targetCalories,
          proteinG: s.macros.proteinG,
          carbsG: s.macros.carbsG,
          fatG: s.macros.fatG,
        }
      : { calories: this.targetCalories() };
  });

  readonly remaining = computed(() =>
    Math.max(0, this.targetCalories() - Math.round(this.totals().calories)),
  );

  readonly goalLabel = computed(() => {
    const t = this.goal()?.goal?.type;
    if (t === 'lose') return 'Bajar de peso';
    if (t === 'gain') return 'Subir de peso';
    return 'Mantener peso';
  });

  constructor() {
    forkJoin({
      diary: this.diarySrv.getDay(toIsoDate()),
      goal: this.goalsSrv.get(),
    }).subscribe({
      next: ({ diary, goal }) => {
        this.diary.set(diary);
        this.goal.set(goal);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
