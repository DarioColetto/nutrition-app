import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BrowserMultiFormatReader, IScannerControls } from '@zxing/browser';
import { BarcodeFormat, DecodeHintType } from '@zxing/library';

@Component({
  selector: 'app-barcode-scanner-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  template: `
    <h2 mat-dialog-title>
      <mat-icon>qr_code_scanner</mat-icon>
      Escanear código de barras
    </h2>

    <mat-dialog-content class="scanner">
      @if (initializing()) {
        <div class="center">
          <mat-progress-spinner diameter="32" mode="indeterminate"></mat-progress-spinner>
          <p class="muted">Inicializando cámara...</p>
        </div>
      }

      @if (error()) {
        <div class="error">
          <mat-icon>error_outline</mat-icon>
          <span>{{ error() }}</span>
        </div>
      }

      <div class="video-wrap" [class.hidden]="initializing() || !!error()">
        <video
          #video
          playsinline
          muted
          autoplay
          [class.mirrored]="mirrored()"
          (click)="focusAt($event)"
        ></video>
        <div class="reticle"></div>
        <div class="scan-line"></div>
        <span class="status-chip">
          <span class="dot"></span>
          Buscando código...
        </span>
        @if (focusSupported()) {
          <span class="focus-hint">Toca para enfocar</span>
        }
      </div>

      <div class="tips muted">
        <strong>Consejos:</strong>
        <ul>
          <li>Buena luz, sin reflejos sobre el código.</li>
          <li>Mantené el código <em>llenando el rectángulo</em>.</li>
          <li>Webcams de laptop suelen no enfocar a menos de ~30 cm.</li>
        </ul>
      </div>

      @if (devices().length > 1) {
        <mat-form-field appearance="outline" class="full-bleed">
          <mat-label>Cámara</mat-label>
          <mat-select [formControl]="deviceCtrl">
            @for (d of devices(); track d.deviceId) {
              <mat-option [value]="d.deviceId">
                {{ d.label || 'Cámara ' + d.deviceId.slice(0, 6) }}
              </mat-option>
            }
          </mat-select>
        </mat-form-field>
      }

      <p class="hint muted">
        Apuntá el código al centro. Soporta EAN-8, EAN-13, UPC-A, UPC-E y QR.
      </p>

      <details class="manual">
        <summary>Ingresar código a mano</summary>
        <form (submit)="submitManual($event)">
          <mat-form-field appearance="outline" class="full-bleed">
            <mat-label>Código de barras</mat-label>
            <input matInput [formControl]="manualCtrl" inputmode="numeric" autocomplete="off" />
          </mat-form-field>
          <button mat-stroked-button color="primary" type="submit" [disabled]="!manualCtrl.value">
            Buscar
          </button>
        </form>
      </details>
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button mat-button (click)="close()">Cancelar</button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      .scanner {
        min-width: 320px;
        max-width: 540px;
      }
      .video-wrap {
        position: relative;
        width: 100%;
        aspect-ratio: 4 / 3;
        background: #000;
        border-radius: 8px;
        overflow: hidden;
      }
      .video-wrap.hidden {
        display: none;
      }
      video {
        width: 100%;
        height: 100%;
        object-fit: cover;
        cursor: crosshair;
      }
      video.mirrored {
        transform: scaleX(-1);
      }
      .focus-hint {
        position: absolute;
        bottom: 8px;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(0, 0, 0, 0.55);
        color: #fff;
        font-size: 0.75rem;
        padding: 2px 10px;
        border-radius: 12px;
        pointer-events: none;
      }
      .status-chip {
        position: absolute;
        top: 8px;
        left: 8px;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        background: rgba(0, 0, 0, 0.55);
        color: #fff;
        font-size: 0.78rem;
        padding: 4px 10px;
        border-radius: 12px;
        pointer-events: none;
      }
      .status-chip .dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #4caf50;
        animation: pulse 1.2s ease-in-out infinite;
      }
      @keyframes pulse {
        0%, 100% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.4; transform: scale(0.7); }
      }
      .scan-line {
        position: absolute;
        left: 12%;
        right: 12%;
        top: 50%;
        height: 2px;
        background: linear-gradient(
          90deg,
          transparent,
          var(--mat-sys-primary) 50%,
          transparent
        );
        animation: sweep 2s ease-in-out infinite;
        pointer-events: none;
      }
      @keyframes sweep {
        0%, 100% { transform: translateY(-30%); opacity: 0.3; }
        50% { transform: translateY(30%); opacity: 1; }
      }
      .tips {
        font-size: 0.82rem;
        margin-top: 12px;
      }
      .tips ul {
        margin: 4px 0 0;
        padding-left: 20px;
      }
      .reticle {
        position: absolute;
        inset: 20% 10%;
        border: 2px solid var(--mat-sys-primary);
        border-radius: 12px;
        box-shadow: 0 0 0 9999px rgba(0, 0, 0, 0.35);
        pointer-events: none;
      }
      .center {
        display: grid;
        place-items: center;
        gap: 8px;
        padding: 32px 0;
      }
      .error {
        display: flex;
        align-items: center;
        gap: 8px;
        color: var(--mat-sys-error);
        padding: 12px;
        background: var(--mat-sys-error-container);
        border-radius: 8px;
        margin-bottom: 8px;
      }
      .hint {
        font-size: 0.85rem;
        margin-top: 8px;
      }
      .muted {
        color: var(--mat-sys-on-surface-variant);
      }
      details.manual {
        margin-top: 12px;
      }
      details.manual summary {
        cursor: pointer;
        padding: 8px 0;
        color: var(--mat-sys-primary);
      }
      details.manual form {
        display: flex;
        flex-direction: column;
        gap: 4px;
        align-items: flex-start;
      }
    `,
  ],
})
export class BarcodeScannerDialog implements AfterViewInit, OnDestroy {
  private readonly dialogRef = inject(MatDialogRef<BarcodeScannerDialog, string | null>);

  readonly videoRef = viewChild<ElementRef<HTMLVideoElement>>('video');
  readonly initializing = signal(true);
  readonly error = signal<string | null>(null);
  readonly devices = signal<MediaDeviceInfo[]>([]);
  readonly mirrored = signal(false);
  readonly focusSupported = signal(false);

  readonly deviceCtrl = new FormControl<string | null>(null);
  readonly manualCtrl = new FormControl<string>('', { nonNullable: true });

  private reader: BrowserMultiFormatReader;
  private controls: IScannerControls | null = null;
  private currentTrack: MediaStreamTrack | null = null;

  constructor() {
    const hints = new Map<DecodeHintType, unknown>();
    // Lista amplia: en supermercados aparecen EAN/UPC, pero también Code 128 (logística),
    // ITF (cajas) y Codabar. QR y DataMatrix por si vienen en envases nuevos.
    hints.set(DecodeHintType.POSSIBLE_FORMATS, [
      BarcodeFormat.EAN_13,
      BarcodeFormat.EAN_8,
      BarcodeFormat.UPC_A,
      BarcodeFormat.UPC_E,
      BarcodeFormat.CODE_128,
      BarcodeFormat.CODE_39,
      BarcodeFormat.ITF,
      BarcodeFormat.CODABAR,
      BarcodeFormat.QR_CODE,
      BarcodeFormat.DATA_MATRIX,
    ]);
    hints.set(DecodeHintType.TRY_HARDER, true);
    this.reader = new BrowserMultiFormatReader(hints);

    this.deviceCtrl.valueChanges.subscribe((deviceId) => {
      if (deviceId) this.start(deviceId);
    });
  }

  async ngAfterViewInit() {
    if (!navigator.mediaDevices?.getUserMedia) {
      this.error.set('Tu navegador no soporta acceso a la cámara.');
      this.initializing.set(false);
      return;
    }
    try {
      // Pedimos permisos primero (sin esto, enumerateDevices devuelve labels vacíos).
      const tmp = await navigator.mediaDevices.getUserMedia({ video: true });
      tmp.getTracks().forEach((t) => t.stop());

      const all = await BrowserMultiFormatReader.listVideoInputDevices();
      this.devices.set(all);
      // Preferimos cámara trasera si la hay (label suele incluir 'back' o 'rear').
      const back = all.find((d) => /back|rear|environment/i.test(d.label));
      const initial = back?.deviceId ?? all[0]?.deviceId ?? null;
      this.deviceCtrl.setValue(initial, { emitEvent: false });
      if (initial) await this.start(initial);
      else {
        this.error.set('No se detectaron cámaras.');
        this.initializing.set(false);
      }
    } catch (err) {
      this.error.set(this.friendlyError(err));
      this.initializing.set(false);
    }
  }

  private async start(deviceId: string) {
    this.controls?.stop();
    this.error.set(null);
    this.initializing.set(true);
    const video = this.videoRef()?.nativeElement;
    if (!video) return;

    try {
      // Forzamos HD para que el código se vea con suficiente nitidez para decodificar.
      // Las webcams de laptop suelen abrir en 640x480 por defecto y eso a ZXing le cuesta.
      const constraints: MediaStreamConstraints = {
        video: {
          deviceId: { exact: deviceId },
          width: { ideal: 1920, min: 1280 },
          height: { ideal: 1080, min: 720 },
          frameRate: { ideal: 30, min: 15 },
        },
        audio: false,
      };

      this.controls = await this.reader.decodeFromConstraints(
        constraints,
        video,
        (result) => {
          if (result) {
            const text = result.getText();
            this.dialogRef.close(text);
          }
        },
      );

      // El stream ya está corriendo: tomamos el track para configurar foco y detectar facing.
      const stream = video.srcObject as MediaStream | null;
      this.currentTrack = stream?.getVideoTracks()[0] ?? null;
      this.applyTrackFeatures();

      this.initializing.set(false);
    } catch (err) {
      this.error.set(this.friendlyError(err));
      this.initializing.set(false);
    }
  }

  private applyTrackFeatures() {
    const track = this.currentTrack;
    if (!track) return;

    // 1) Detectar facingMode -> espejar solo si es 'user' (cámara frontal/selfie).
    const settings = track.getSettings() as MediaTrackSettings & { facingMode?: string };
    const facing = settings.facingMode;
    // Si no sabemos el facing (caso típico en webcams de laptop), heurística por label.
    const label = track.label.toLowerCase();
    const looksFront = facing === 'user' || /front|user|integrated|facetime/.test(label);
    this.mirrored.set(looksFront);

    // 2) Foco continuo si la cámara lo soporta.
    const caps = (track.getCapabilities?.() ?? {}) as MediaTrackCapabilities & {
      focusMode?: string[];
      pointsOfInterest?: unknown;
    };
    const supportsFocus =
      Array.isArray(caps.focusMode) &&
      (caps.focusMode.includes('continuous') || caps.focusMode.includes('single-shot'));
    this.focusSupported.set(supportsFocus || !!caps.pointsOfInterest);

    if (supportsFocus) {
      const mode = caps.focusMode!.includes('continuous') ? 'continuous' : 'single-shot';
      track
        .applyConstraints({ advanced: [{ focusMode: mode } as MediaTrackConstraintSet] })
        .catch(() => {
          /* ignorar: no todas las cámaras lo aceptan aunque lo expongan */
        });
    }
  }

  /** Tap-to-focus: setea el punto de interés en la posición clickeada. */
  focusAt(event: MouseEvent) {
    const track = this.currentTrack;
    if (!track) return;
    const caps = (track.getCapabilities?.() ?? {}) as MediaTrackCapabilities & {
      pointsOfInterest?: unknown;
      focusMode?: string[];
    };
    if (!caps.pointsOfInterest && !caps.focusMode?.includes('single-shot')) return;

    const target = event.currentTarget as HTMLVideoElement;
    const rect = target.getBoundingClientRect();
    let x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    // Si está espejado, invertimos el x para que coincida con la imagen real.
    if (this.mirrored()) x = 1 - x;

    const advanced: MediaTrackConstraintSet[] = [];
    if (caps.pointsOfInterest) {
      advanced.push({ pointsOfInterest: [{ x, y }] } as MediaTrackConstraintSet);
    }
    if (caps.focusMode?.includes('single-shot')) {
      advanced.push({ focusMode: 'single-shot' } as MediaTrackConstraintSet);
    }
    track.applyConstraints({ advanced }).catch(() => {
      /* algunas cámaras rechazan el constraint silenciosamente */
    });
  }

  submitManual(event: Event) {
    event.preventDefault();
    const v = this.manualCtrl.value.trim();
    if (v) this.dialogRef.close(v);
  }

  close() {
    this.dialogRef.close(null);
  }

  ngOnDestroy() {
    this.controls?.stop();
    this.controls = null;
    this.currentTrack = null;
  }

  private friendlyError(err: unknown): string {
    if (!(err instanceof Error)) return 'No se pudo iniciar la cámara.';
    if (err.name === 'NotAllowedError')
      return 'Permiso de cámara denegado. Habilitá el permiso en el navegador.';
    if (err.name === 'NotFoundError') return 'No se encontró ninguna cámara.';
    if (err.name === 'NotReadableError')
      return 'La cámara está siendo usada por otra aplicación.';
    return err.message || 'Error desconocido al acceder a la cámara.';
  }
}
