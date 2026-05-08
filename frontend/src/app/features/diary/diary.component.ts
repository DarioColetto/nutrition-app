import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatTooltipModule } from '@angular/material/tooltip';
import { DiaryService } from '../../core/services/diary.service';
import { GoalsService } from '../../core/services/goals.service';
import {
  DiaryDayResponse,
  FoodLogEntry,
  GoalResponse,
  MEALS,
  Nutrients,
  OffProductSummary,
} from '../../core/models/nutrition.model';
import { Meal } from '../../core/models/user.model';
import { MacroSummaryComponent } from '../../shared/components/macro-summary.component';
import { fromIsoDate, toIsoDate } from '../../shared/utils/date.util';
import { FoodSearchDialog } from './food-search.dialog';

@Component({
  selector: 'app-diary',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatDatepickerModule,
    MatDialogModule,
    MatProgressSpinnerModule,
    MatExpansionModule,
    MatTooltipModule,
    MacroSummaryComponent,
  ],
  template: `
    <div class="header">
      <h1 class="section-title">Diario de comidas</h1>
      <mat-form-field appearance="outline" subscriptSizing="dynamic">
        <mat-label>Fecha</mat-label>
        <input
          matInput
          [matDatepicker]="picker"
          [value]="dateValue()"
          (dateChange)="onDateChange($event.value)"
          [max]="today"
        />
        <mat-datepicker-toggle matIconSuffix [for]="picker"></mat-datepicker-toggle>
        <mat-datepicker #picker></mat-datepicker>
      </mat-form-field>
    </div>

    @if (loading()) {
      <div class="center"><mat-progress-spinner diameter="32" mode="indeterminate" /></div>
    } @else {
      <mat-card>
        <mat-card-header>
          <mat-card-title>Totales del día</mat-card-title>
        </mat-card-header>
        <mat-card-content>
          <app-macro-summary [nutrients]="totals()" [targets]="targets()" />
        </mat-card-content>
      </mat-card>

      @for (meal of meals; track meal.key) {
        <mat-card>
          <mat-card-header>
            <mat-card-title class="meal-title">
              <mat-icon>{{ meal.icon }}</mat-icon>
              {{ meal.label }}
              <span class="kcal-tag">
                {{ perMeal()[meal.key].calories | number: '1.0-0' }} kcal
              </span>
            </mat-card-title>
            <span class="spacer"></span>
            <button mat-stroked-button color="primary" (click)="openSearch(meal.key)">
              <mat-icon>add</mat-icon>
              Agregar
            </button>
          </mat-card-header>
          <mat-card-content>
            @if (entriesByMeal()[meal.key].length === 0) {
              <p class="muted">Sin alimentos registrados.</p>
            } @else {
              @for (entry of entriesByMeal()[meal.key]; track entry._id) {
                <div class="entry">
                  <div class="entry__main">
                    <strong>{{ entry.productName }}</strong>
                    @if (entry.brand) {
                      <span class="muted">{{ entry.brand }}</span>
                    }
                    <span class="muted">
                      {{ entry.servings }} × {{ entry.servingSizeG }} g
                    </span>
                  </div>
                  <div class="entry__macros">
                    <span>{{ entry.nutrients.calories | number: '1.0-0' }} kcal</span>
                    <span>P {{ entry.nutrients.proteinG | number: '1.0-1' }}</span>
                    <span>C {{ entry.nutrients.carbsG | number: '1.0-1' }}</span>
                    <span>G {{ entry.nutrients.fatG | number: '1.0-1' }}</span>
                  </div>
                  <div class="entry__actions">
                    <button
                      mat-icon-button
                      matTooltip="Cambiar porciones"
                      (click)="adjustServings(entry)"
                    >
                      <mat-icon>tune</mat-icon>
                    </button>
                    <button mat-icon-button matTooltip="Borrar" (click)="remove(entry)">
                      <mat-icon>delete</mat-icon>
                    </button>
                  </div>

                  @if (hasMicros(entry.nutrients)) {
                    <mat-expansion-panel class="micros">
                      <mat-expansion-panel-header>
                        <mat-panel-title>Micronutrientes</mat-panel-title>
                      </mat-expansion-panel-header>
                      <div class="micros__grid">
                        @for (m of microsList(entry.nutrients); track m.key) {
                          <span><strong>{{ m.label }}:</strong> {{ m.value }}</span>
                        }
                      </div>
                    </mat-expansion-panel>
                  }
                </div>
              }
            }
          </mat-card-content>
        </mat-card>
      }
    }
  `,
  styles: [
    `
      .header {
        display: flex;
        align-items: center;
        gap: 16px;
        flex-wrap: wrap;
        margin-bottom: 12px;
      }
      .meal-title {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .kcal-tag {
        margin-left: auto;
        font-weight: 400;
        font-size: 0.9rem;
        color: var(--mat-sys-on-surface-variant);
      }
      .entry {
        display: grid;
        grid-template-columns: 1fr auto auto;
        gap: 12px;
        align-items: center;
        padding: 8px 0;
        border-bottom: 1px solid var(--mat-sys-outline-variant);
      }
      .entry:last-of-type {
        border-bottom: none;
      }
      .entry__main {
        display: flex;
        flex-direction: column;
      }
      .entry__macros {
        display: flex;
        gap: 12px;
        font-size: 0.85rem;
        color: var(--mat-sys-on-surface-variant);
      }
      .micros {
        grid-column: 1 / -1;
        margin-top: 4px;
      }
      .micros__grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
        gap: 6px;
        font-size: 0.85rem;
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
export class DiaryComponent {
  private readonly fb = inject(FormBuilder);
  private readonly diarySrv = inject(DiaryService);
  private readonly goalsSrv = inject(GoalsService);
  private readonly dialog = inject(MatDialog);

  readonly today = new Date();
  readonly meals = MEALS;
  readonly loading = signal(true);
  readonly date = signal<string>(toIsoDate());
  readonly diary = signal<DiaryDayResponse | null>(null);
  readonly goal = signal<GoalResponse | null>(null);

  readonly dateValue = computed(() => fromIsoDate(this.date()));

  readonly totals = computed(
    () => this.diary()?.totals ?? { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 },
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

  readonly entriesByMeal = computed(
    () =>
      this.diary()?.meals ?? {
        breakfast: [] as FoodLogEntry[],
        lunch: [] as FoodLogEntry[],
        dinner: [] as FoodLogEntry[],
        snack: [] as FoodLogEntry[],
      },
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
      : {};
  });

  constructor() {
    this.goalsSrv.get().subscribe((g) => this.goal.set(g));
    this.reload();
  }

  onDateChange(value: Date | null) {
    if (!value) return;
    this.date.set(toIsoDate(value));
    this.reload();
  }

  reload() {
    this.loading.set(true);
    this.diarySrv.getDay(this.date()).subscribe({
      next: (d) => {
        this.diary.set(d);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  openSearch(meal: Meal) {
    const ref = this.dialog.open<FoodSearchDialog, void, OffProductSummary | null>(
      FoodSearchDialog,
    );
    ref.afterClosed().subscribe((product) => {
      if (!product) return;
      this.addFromOff(product, meal, 1);
    });
  }

  private addFromOff(product: OffProductSummary, meal: Meal, servings: number) {
    const factor = (product.servingSizeG * servings) / 100;
    const n = product.nutrientsPer100g;
    const nutrients: Nutrients = {
      calories: round(n.calories * factor),
      proteinG: round(n.proteinG * factor),
      carbsG: round(n.carbsG * factor),
      fatG: round(n.fatG * factor),
      fiberG: round((n.fiberG ?? 0) * factor),
      sugarsG: round((n.sugarsG ?? 0) * factor),
      sodiumMg: round((n.sodiumMg ?? 0) * factor),
      saturatedFatG: round((n.saturatedFatG ?? 0) * factor),
      micros: scaleMicros(n.micros, factor),
    };

    this.diarySrv
      .create({
        date: this.date(),
        meal,
        source: 'off',
        barcode: product.barcode,
        productName: product.productName,
        brand: product.brand,
        servingSizeG: product.servingSizeG,
        servings,
        nutrients,
      })
      .subscribe(() => this.reload());
  }

  adjustServings(entry: FoodLogEntry) {
    const input = window.prompt('Cantidad de porciones', entry.servings.toString());
    if (input === null) return;
    const servings = Number(input);
    if (!Number.isFinite(servings) || servings <= 0) return;
    const factor = servings / entry.servings;
    const n = entry.nutrients;
    const nutrients: Nutrients = {
      calories: round(n.calories * factor),
      proteinG: round(n.proteinG * factor),
      carbsG: round(n.carbsG * factor),
      fatG: round(n.fatG * factor),
      fiberG: round((n.fiberG ?? 0) * factor),
      sugarsG: round((n.sugarsG ?? 0) * factor),
      sodiumMg: round((n.sodiumMg ?? 0) * factor),
      saturatedFatG: round((n.saturatedFatG ?? 0) * factor),
      micros: scaleMicros(n.micros, factor),
    };
    this.diarySrv.update(entry._id, { servings, nutrients }).subscribe(() => this.reload());
  }

  remove(entry: FoodLogEntry) {
    if (!window.confirm(`Borrar "${entry.productName}"?`)) return;
    this.diarySrv.remove(entry._id).subscribe(() => this.reload());
  }

  hasMicros(n: Nutrients): boolean {
    return !!(n.micros && Object.keys(n.micros).length > 0);
  }

  microsList(n: Nutrients) {
    if (!n.micros) return [];
    return Object.entries(n.micros).map(([key, value]) => ({
      key,
      label: humanizeMicro(key),
      value: formatMicro(key, value),
    }));
  }
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}

function scaleMicros(
  micros: Record<string, number> | undefined,
  factor: number,
): Record<string, number> {
  if (!micros) return {};
  return Object.fromEntries(Object.entries(micros).map(([k, v]) => [k, round(v * factor)]));
}

const MICRO_LABELS: Record<string, string> = {
  'vitamin-a': 'Vitamina A',
  'vitamin-c': 'Vitamina C',
  'vitamin-d': 'Vitamina D',
  'vitamin-e': 'Vitamina E',
  'vitamin-k': 'Vitamina K',
  'vitamin-b1': 'B1 (Tiamina)',
  'vitamin-b2': 'B2 (Riboflavina)',
  'vitamin-b6': 'B6',
  'vitamin-b9': 'B9 (Folato)',
  'vitamin-b12': 'B12',
  calcium: 'Calcio',
  iron: 'Hierro',
  magnesium: 'Magnesio',
  potassium: 'Potasio',
  zinc: 'Zinc',
  phosphorus: 'Fósforo',
};

function humanizeMicro(key: string): string {
  return MICRO_LABELS[key] ?? key;
}

function formatMicro(key: string, value: number): string {
  // OFF expone vitaminas y minerales generalmente en gramos por 100g.
  // Convertimos a mg / µg cuando aplica para ser más legibles.
  const v = value;
  if (key.startsWith('vitamin-d') || key.startsWith('vitamin-b12') || key.startsWith('vitamin-k')) {
    return `${(v * 1_000_000).toFixed(1)} µg`;
  }
  if (key.startsWith('vitamin-')) return `${(v * 1000).toFixed(1)} mg`;
  return `${(v * 1000).toFixed(1)} mg`;
}
