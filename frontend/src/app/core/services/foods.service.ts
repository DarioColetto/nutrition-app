import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { OffProductSummary, OffSearchResponse } from '../models/nutrition.model';

@Injectable({ providedIn: 'root' })
export class FoodsService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/foods`;

  search(q: string, page = 1, pageSize = 20) {
    const params = new HttpParams()
      .set('q', q)
      .set('page', page.toString())
      .set('pageSize', pageSize.toString());
    return this.http.get<OffSearchResponse>(`${this.base}/search`, { params });
  }

  getByBarcode(barcode: string) {
    return this.http.get<{ product: OffProductSummary }>(`${this.base}/${barcode}`);
  }
}
