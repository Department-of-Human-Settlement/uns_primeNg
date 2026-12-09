/**
 * One row from the backend `AuditLogs` table (GET /audit-log).
 * Records who changed which entity, which fields changed, and when.
 */
export interface AuditLogDto {
    id: number;
    requestId: string;
    actorType: string; // 'user' | 'api_key' | 'anonymous'
    actorId: number | null;
    actorName: string | null;
    actorCid: string | null;
    action: string; // 'CREATE' | 'UPDATE' | 'DELETE' | 'REVERT'
    entityType: string;
    entityId: string;
    changedFields: string[] | null;
    before: Record<string, unknown> | null;
    after: Record<string, unknown> | null;
    method: string | null;
    path: string | null;
    createdAt: string;
    updatedAt: string;
    revertedAt: string | null;
    revertedByAuditId: number | null;
}

/** Filters accepted by GET /audit-log. */
export interface AuditLogQuery {
    entityType?: string;
    excludeEntityType?: string;
    entityId?: string;
    actorCid?: string;
    actorType?: string;
    action?: string;
    requestId?: string;
    from?: string;
    to?: string;
    limit?: number;
    offset?: number;
}

/** Shape returned by Sequelize findAndCountAll on GET /audit-log. */
export interface AuditLogResponse {
    count: number;
    rows: AuditLogDto[];
}
