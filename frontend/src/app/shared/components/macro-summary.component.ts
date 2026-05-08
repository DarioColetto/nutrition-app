import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Nutrients } from '../../core/models/nutrition.model';

interface Targets {
  calories?: number;
  proteinG?: number;
  carbsG?: number;
  fatG?: number;
}

interface Row {
  label: string;
  value: number;
  unit: string;
  target?: number;
  pct: number;
  color: 'primary' | 'accent' | 'warn';
}

@Component({
  selector: 'app-macro-summary',
  standalone: true,
  imports: [CommonModule, MatProgressBarModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (row of rows(); track row.label) {
      <div class="macro-row">
        <div class="macro-row__top">
          <strong>{{ row.label }}</strong>
          <span>
            {{ row.value | number: '1.0-0' }}{{ row.unit }}
            @if (row.target) {
              / {{ row.target | number: '1.0-0' }}{{ row.unit }}
            }
          </span>
        </div>
        <mat-progress-bar
          mode="determinate"
          [value]="row.pct"
          [color]="row.color"
        ></mat-progress-bar>
      </div>
    }
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .macro-row {
        margin-bottom: 12px;
      }
      .macro-row__top {
        display: flex;
        justify-content: space-between;
        font-size: 0.92rem;
        margin-bottom: 4px;
      }
    `,
  ],
})
export class MacroSummaryComponent {
  readonly nutrients = input.required<Nutrients>();
  readonly targets = input<Targets>({});

  readonly rows = computed<Row[]>(() => {
    const n = this.nutrients();
    const t = this.targets();
    const pct = (val: number, target?: number) =>
      !target || target <= 0 ? 0 : Math.min(100, Math.round((val / target) * 100));
    return [
      {
        label: 'Calorías',
        value: n.calories,
        unit: ' kcal',
        target: t.calories,
        pct: pct(n.calories, t.calories),
        color: 'primary',
      },
      {
        label: 'Proteínas',
        value: n.proteinG,
        unit: ' g',
        target: t.proteinG,
        pct: pct(n.proteinG, t.proteinG),
        color: 'accent',
      },
      {
        label: 'Carbohidratos',
        value: n.carbsG,
        unit: ' g',
        target: t.carbsG,
        pct: pct(n.carbsG, t.carbsG),
        color: 'primary',
      },
      {
        label: 'Grasas',
        value: n.fatG,
        unit: ' g',
        target: t.fatG,
        pct: pct(n.fatG, t.fatG),
        color: 'warn',
      },
    ];
  });
}
