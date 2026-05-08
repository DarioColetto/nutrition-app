import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ProfileService } from '../../core/services/profile.service';
import { AuthService } from '../../core/services/auth.service';
import { ActivityLevel, Sex } from '../../core/models/user.model';
import { toIsoDate } from '../../shared/utils/date.util';

const ACTIVITY_OPTIONS: { value: ActivityLevel; label: string }[] = [
  { value: 'sedentary', label: 'Sedentario (poca o nula actividad)' },
  { value: 'light', label: 'Ligero (1-3 días/sem)' },
  { value: 'moderate', label: 'Moderado (3-5 días/sem)' },
  { value: 'active', label: 'Activo (6-7 días/sem)' },
  { value: 'veryActive', label: 'Muy activo (atleta / trabajo físico)' },
];

const SEX_OPTIONS: { value: Sex; label: string }[] = [
  { value: 'male', label: 'Masculino' },
  { value: 'female', label: 'Femenino' },
  { value: 'other', label: 'Otro / prefiero no decir' },
];

@Component({
  selector: 'app-profile',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatDatepickerModule,
    MatProgressSpinnerModule,
  ],
  template: `
    <h1 class="section-title">Perfil</h1>

    @if (loading()) {
      <div class="center"><mat-progress-spinner diameter="32" mode="indeterminate" /></div>
    } @else {
      <mat-card>
        <mat-card-header>
          <mat-card-title>Datos personales</mat-card-title>
          <mat-card-subtitle>Email: {{ email() }}</mat-card-subtitle>
        </mat-card-header>
        <mat-card-content>
          <form [formGroup]="form" (ngSubmit)="save()" class="grid">
            <mat-form-field appearance="outline">
              <mat-label>Nombre</mat-label>
              <input matInput formControlName="firstName" />
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Apellido</mat-label>
              <input matInput formControlName="lastName" />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Fecha de nacimiento</mat-label>
              <input matInput [matDatepicker]="bp" formControlName="birthDate" />
              <mat-datepicker-toggle matIconSuffix [for]="bp"></mat-datepicker-toggle>
              <mat-datepicker #bp></mat-datepicker>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Sexo biológico</mat-label>
              <mat-select formControlName="sex">
                @for (s of sexOptions; track s.value) {
                  <mat-option [value]="s.value">{{ s.label }}</mat-option>
                }
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Altura (cm)</mat-label>
              <input matInput type="number" formControlName="heightCm" min="50" max="260" />
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Peso (kg)</mat-label>
              <input matInput type="number" formControlName="weightKg" min="20" max="400" />
            </mat-form-field>

            <mat-form-field appearance="outline" class="span-2">
              <mat-label>Nivel de actividad</mat-label>
              <mat-select formControlName="activityLevel">
                @for (a of activityOptions; track a.value) {
                  <mat-option [value]="a.value">{{ a.label }}</mat-option>
                }
              </mat-select>
            </mat-form-field>

            <div class="actions span-2">
              <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid">
                <mat-icon>save</mat-icon>
                Guardar
              </button>
            </div>
          </form>
        </mat-card-content>
      </mat-card>
    }
  `,
  styles: [
    `
      .grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 12px;
      }
      .span-2 {
        grid-column: span 2;
      }
      .actions {
        display: flex;
        justify-content: flex-end;
      }
      @media (max-width: 600px) {
        .grid {
          grid-template-columns: 1fr;
        }
        .span-2 {
          grid-column: auto;
        }
      }
      .center {
        display: grid;
        place-items: center;
        padding: 64px;
      }
    `,
  ],
})
export class ProfileComponent {
  private readonly fb = inject(FormBuilder);
  private readonly profileSrv = inject(ProfileService);
  private readonly auth = inject(AuthService);
  private readonly snack = inject(MatSnackBar);

  readonly loading = signal(true);
  readonly sexOptions = SEX_OPTIONS;
  readonly activityOptions = ACTIVITY_OPTIONS;

  readonly email = () => this.auth.user()?.email ?? '';

  readonly form = this.fb.nonNullable.group({
    firstName: [''],
    lastName: [''],
    birthDate: [null as Date | null],
    sex: ['other' as Sex],
    heightCm: [null as number | null, [Validators.min(50), Validators.max(260)]],
    weightKg: [null as number | null, [Validators.min(20), Validators.max(400)]],
    activityLevel: ['moderate' as ActivityLevel],
  });

  constructor() {
    this.profileSrv.get().subscribe(({ profile }) => {
      this.form.patchValue({
        firstName: profile.firstName ?? '',
        lastName: profile.lastName ?? '',
        birthDate: profile.birthDate ? new Date(profile.birthDate) : null,
        sex: profile.sex ?? 'other',
        heightCm: profile.heightCm ?? null,
        weightKg: profile.weightKg ?? null,
        activityLevel: profile.activityLevel ?? 'moderate',
      });
      this.loading.set(false);
    });
  }

  save() {
    const v = this.form.getRawValue();
    this.profileSrv
      .update({
        firstName: v.firstName,
        lastName: v.lastName,
        birthDate: v.birthDate ? toIsoDate(v.birthDate) : undefined,
        sex: v.sex,
        heightCm: v.heightCm ?? undefined,
        weightKg: v.weightKg ?? undefined,
        activityLevel: v.activityLevel,
      })
      .subscribe({
        next: () => {
          this.auth.refreshMe().subscribe();
          this.snack.open('Perfil actualizado ✓', 'Cerrar', { duration: 2500 });
        },
      });
  }
}
