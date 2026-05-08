import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Goal, GoalResponse } from '../models/nutrition.model';

@Injectable({ providedIn: 'root' })
export class GoalsService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/goals`;

  get() {
    return this.http.get<GoalResponse>(this.base);
  }

  update(goal: Partial<Goal>) {
    return this.http.put<GoalResponse>(this.base, goal);
  }
}
