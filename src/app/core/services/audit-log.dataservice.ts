import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { API_URL } from '../constants/constants';
import {
    AuditLogDto,
    AuditLogQuery,
    AuditLogResponse,
} from '../models/audit/audit-log.dto';

@Injectable({
    providedIn: 'root',
})
export class AuditLogDataService {
    apiUrl = API_URL;

    constructor(private http: HttpClient) {}

    /**
     * Full change-trail log (who changed what, when).
     * Backed by GET /audit-log — requires admin/supervisor/superadmin role.
     * The AuthInterceptor attaches the Bearer token automatically.
     */
    GetAuditLogs(query: AuditLogQuery = {}) {
        let params = new HttpParams();
        Object.entries(query).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                params = params.set(key, String(value));
            }
        });
        return this.http.get<AuditLogResponse>(`${this.apiUrl}/audit-log`, {
            params,
        });
    }

    /** Full history of a single record, e.g. ('Building', 123). */
    GetEntityHistory(entityType: string, entityId: string | number) {
        return this.http.get<AuditLogDto[]>(
            `${this.apiUrl}/audit-log/entity/${entityType}/${entityId}`
        );
    }
}
