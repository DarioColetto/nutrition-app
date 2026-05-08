import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { UserProfile } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/profile`;

  get() {
    return this.http.get<{ profile: UserProfile }>(this.base);
  }

  update(profile: Partial<UserProfile>) {
    return this.http.put<{ profile: UserProfile }>(this.base, profile);
  }
}
