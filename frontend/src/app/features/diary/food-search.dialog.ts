import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { debounceTime, distinctUntilChanged, filter, switchMap, tap } from 'rxjs';
import { FoodsService } from '../../core/services/foods.service';
import { OffProductSummary } from '../../core/models/nutrition.model';
import { BarcodeScannerDialog } from './barcode-scanner.dialog';

@Component({
  selector: 'app-food-search-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatListModule,
    MatProgressSpinnerModule,
  ],
  template: `
    <h2 mat-dialog-title>Buscar alimento (Open Food Facts)</h2>
    <mat-dialog-content>
      <button
        mat-stroked-button
        color="primary"
        type="button"
        class="scan-btn full-bleed"
        (click)="openScanner()"
      >
        <mat-icon>qr_code_scanner</mat-icon>
        Escanear código de barras
      </button>

      <mat-form-field appearance="outline" class="full-bleed">
        <mat-label>Buscar</mat-label>
        <input
          matInput
          [formControl]="query"
          autocomplete="off"
          placeholder="ej: yogur natural"
        />
        <mat-icon matSuffix>search</mat-icon>
      </mat-form-field>

      @if (loading()) {
        <div class="center">
          <mat-progress-spinner diameter="32" mode="indeterminate" />
        </div>
      } @else if (results().length === 0 && query.value && (query.value?.length ?? 0) >= 2) {
        <p class="muted">Sin resultados</p>
      } @else {
        <mat-nav-list>
          @for (p of results(); track p.barcode) {
            <a mat-list-item (click)="select(p)" tabindex="0">
              <span matListItemTitle>{{ p.productName }}</span>
              <span matListItemLine class="muted">
                {{ p.brand || 'Sin marca' }} · {{ p.nutrientsPer100g.calories | number: '1.0-0' }}
                kcal/100g
              </span>
            </a>
          }
        </mat-nav-list>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="close()">Cancelar</button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      mat-dialog-content {
        min-width: 360px;
        max-width: 540px;
      }
      .scan-btn {
        margin-bottom: 12px;
      }
      .center {
        display: grid;
        place-items: center;
        padding: 24px;
      }
      .muted {
        color: var(--mat-sys-on-surface-variant);
      }
    `,
  ],
})
export class FoodSearchDialog {
  private readonly foods = inject(FoodsService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);
  private readonly dialogRef = inject(MatDialogRef<FoodSearchDialog>);

  readonly query = new FormControl('', { nonNullable: true });
  readonly loading = signal(false);
  readonly results = signal<OffProductSummary[]>([]);

  constructor() {
    this.query.valueChanges
      .pipe(
        debounceTime(350),
        distinctUntilChanged(),
        filter((q) => (q ?? '').trim().length >= 2),
        tap(() => this.loading.set(true)),
        switchMap((q) => this.foods.search(q!.trim())),
      )
      .subscribe({
        next: (res) => {
          this.results.set(res.products);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  select(product: OffProductSummary) {
    this.dialogRef.close(product);
  }

  openScanner() {
    const ref = this.dialog.open<BarcodeScannerDialog, void, string | null>(
      BarcodeScannerDialog,
      { disableClose: false, autoFocus: false },
    );
    ref.afterClosed().subscribe((barcode) => {
      if (!barcode) return;
      this.lookupBarcode(barcode);
    });
  }

  private lookupBarcode(barcode: string) {
    this.loading.set(true);
    this.foods.getByBarcode(barcode).subscribe({
      next: ({ product }) => {
        this.loading.set(false);
        this.dialogRef.close(product);
      },
      error: (err) => {
        this.loading.set(false);
        const msg =
          err.status === 404
            ? `No encontramos el producto ${barcode} en Open Food Facts.`
            : 'Error al buscar el producto.';
        this.snack.open(msg, 'Cerrar', { duration: 4000, panelClass: ['snack-error'] });
      },
    });
  }

  close() {
    this.dialogRef.close(null);
  }
}
