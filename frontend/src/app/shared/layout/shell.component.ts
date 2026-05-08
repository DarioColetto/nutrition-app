import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatListModule } from '@angular/material/list';
import { MatMenuModule } from '@angular/material/menu';
import { AuthService } from '../../core/services/auth.service';

interface NavItem {
  label: string;
  icon: string;
  path: string;
}

@Component({
  selector: 'app-shell',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatToolbarModule,
    MatSidenavModule,
    MatIconModule,
    MatButtonModule,
    MatListModule,
    MatMenuModule,
  ],
  template: `
    <mat-sidenav-container class="shell">
      <mat-sidenav
        #sidenav
        [opened]="sidenavOpen()"
        (openedChange)="sidenavOpen.set($event)"
        [mode]="isMobile() ? 'over' : 'side'"
        class="shell__nav"
      >
        <div class="brand">
          <mat-icon>eco</mat-icon>
          <span>Nutrition</span>
        </div>
        <mat-nav-list>
          @for (item of nav; track item.path) {
            <a
              mat-list-item
              [routerLink]="item.path"
              routerLinkActive="active"
              [routerLinkActiveOptions]="{ exact: false }"
            >
              <mat-icon matListItemIcon>{{ item.icon }}</mat-icon>
              <span matListItemTitle>{{ item.label }}</span>
            </a>
          }
        </mat-nav-list>
      </mat-sidenav>

      <mat-sidenav-content class="shell__content">
        <mat-toolbar color="primary" class="shell__toolbar">
          <button
            mat-icon-button
            aria-label="Toggle navigation"
            (click)="sidenavOpen.set(!sidenavOpen())"
          >
            <mat-icon>menu</mat-icon>
          </button>
          <span class="shell__title">Nutrition</span>
          <span class="spacer"></span>

          <button mat-button [matMenuTriggerFor]="userMenu">
            <mat-icon>account_circle</mat-icon>
            <span class="user-email">{{ userEmail() }}</span>
          </button>
          <mat-menu #userMenu="matMenu">
            <button mat-menu-item routerLink="/profile">
              <mat-icon>person</mat-icon>
              <span>Perfil</span>
            </button>
            <button mat-menu-item (click)="logout()">
              <mat-icon>logout</mat-icon>
              <span>Salir</span>
            </button>
          </mat-menu>
        </mat-toolbar>

        <main class="app-container">
          <router-outlet />
        </main>
      </mat-sidenav-content>
    </mat-sidenav-container>
  `,
  styles: [
    `
      .shell {
        height: 100vh;
      }
      .shell__nav {
        width: 240px;
        background: var(--mat-sys-surface-container);
      }
      .brand {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 20px 16px 12px;
        font-size: 1.25rem;
        font-weight: 500;
        color: var(--mat-sys-primary);
      }
      .shell__toolbar {
        position: sticky;
        top: 0;
        z-index: 2;
      }
      .shell__title {
        margin-left: 8px;
        font-weight: 500;
      }
      .user-email {
        margin-left: 8px;
      }
      .active {
        background: var(--mat-sys-secondary-container);
        color: var(--mat-sys-on-secondary-container);
      }
      @media (max-width: 768px) {
        .user-email {
          display: none;
        }
      }
    `,
  ],
})
export class ShellComponent {
  private readonly auth = inject(AuthService);

  readonly sidenavOpen = signal<boolean>(window.innerWidth > 768);
  readonly isMobile = computed(() => false); // simple por ahora; podría observarse por BreakpointObserver

  readonly userEmail = computed(() => this.auth.user()?.email ?? '');

  readonly nav: NavItem[] = [
    { label: 'Dashboard', icon: 'dashboard', path: '/dashboard' },
    { label: 'Diario', icon: 'menu_book', path: '/diary' },
    { label: 'Objetivos', icon: 'flag', path: '/goals' },
    { label: 'Perfil', icon: 'person', path: '/profile' },
  ];

  logout() {
    this.auth.logout();
  }
}
