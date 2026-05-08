import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { DiaryDayResponse, FoodLogEntry } from '../models/nutrition.model';

export interface CreateEntryDto extends Omit<Partial<FoodLogEntry>, '_id' | 'user' | 'createdAt' | 'updatedAt'> {
  date: string;
}

@Injectable({ providedIn: 'root' })
export class DiaryService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/diary`;

  getDay(date: string) {
    const params = new HttpParams().set('date', date);
    return this.http.get<DiaryDayResponse>(this.base, { params });
  }

  create(entry: CreateEntryDto) {
    return this.http.post<{ entry: FoodLogEntry }>(this.base, entry);
  }

  update(entryId: string, entry: Partial<CreateEntryDto>) {
    return this.http.patch<{ entry: FoodLogEntry }>(`${this.base}/${entryId}`, entry);
  }

  remove(entryId: string) {
    return this.http.delete<{ ok: boolean }>(`${this.base}/${entryId}`);
  }
}
