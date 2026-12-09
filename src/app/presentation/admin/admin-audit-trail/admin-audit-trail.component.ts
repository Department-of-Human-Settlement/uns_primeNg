import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TableLazyLoadEvent, TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { DropdownModule } from 'primeng/dropdown';
import { CalendarModule } from 'primeng/calendar';
import { TagModule } from 'primeng/tag';
import { CardModule } from 'primeng/card';
import { InputTextModule } from 'primeng/inputtext';
import { RippleModule } from 'primeng/ripple';
import { CheckboxModule } from 'primeng/checkbox';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { AuditLogDataService } from 'src/app/core/services/audit-log.dataservice';
import {
    AuditLogDto,
    AuditLogQuery,
} from 'src/app/core/models/audit/audit-log.dto';

const CORRECTION_REQUEST_ENTITY = 'CorrectionRequest';

@Component({
    selector: 'app-admin-audit-trail',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        TableModule,
        ButtonModule,
        DropdownModule,
        CalendarModule,
        TagModule,
        CardModule,
        InputTextModule,
        RippleModule,
        CheckboxModule,
        ToastModule,
    ],
    providers: [MessageService],
    templateUrl: './admin-audit-trail.component.html',
    styleUrl: './admin-audit-trail.component.scss',
})
export class AdminAuditTrailComponent implements OnInit {
    logs: AuditLogDto[] = [];
    total = 0;
    loading = false;

    // Pagination (driven by p-table lazy load)
    rows = 50;
    first = 0;

    // Filters
    selectedEntityType: string | null = null;
    selectedAction: string | null = null;
    actorCid = '';
    fromDate: Date | null = null;
    toDate: Date | null = null;
    /** Checked by default — correction-request noise is hidden until you uncheck. */
    hideCorrectionRequests = true;

    expandedRows: { [key: string]: boolean } = {};

    // Dropdown options (kept in sync with backend enums / AUDITABLE_MODELS)
    entityTypeOptions = [
        { label: 'All entities', value: null },
        { label: 'Building', value: 'Building' },
        { label: 'Building detail', value: 'BuildingDetail' },
        { label: 'Building plot', value: 'BuildingPlot' },
        { label: 'Building image', value: 'BuildingImage' },
        { label: 'Building sketch', value: 'BuildingSketch' },
        { label: 'Unit', value: 'Unit' },
        { label: 'Unit detail', value: 'UnitDetail' },
        { label: 'Owner', value: 'Owner' },
        { label: 'Building ownership', value: 'BuildingOwnership' },
        { label: 'Unit ownership', value: 'UnitOwnership' },
        { label: 'Correction request', value: 'CorrectionRequest' },
        { label: 'User', value: 'User' },
    ];
    actionOptions = [
        { label: 'All actions', value: null },
        { label: 'Create', value: 'CREATE' },
        { label: 'Update', value: 'UPDATE' },
        { label: 'Delete', value: 'DELETE' },
        { label: 'Revert', value: 'REVERT' },
    ];

    constructor(
        private auditLogService: AuditLogDataService,
        private messageService: MessageService
    ) {}

    ngOnInit(): void {
        this.fetch();
    }

    /** Called by p-table on first render, paging, and sorting. */
    onLazyLoad(event: TableLazyLoadEvent): void {
        this.first = event.first ?? 0;
        this.rows = event.rows ?? this.rows;
        this.fetch();
    }

    fetch(): void {
        this.loading = true;
        const hideCorrectionRequests = this.shouldHideCorrectionRequests();
        const query: AuditLogQuery = {
            entityType: this.selectedEntityType ?? undefined,
            excludeEntityType: hideCorrectionRequests
                ? CORRECTION_REQUEST_ENTITY
                : undefined,
            action: this.selectedAction ?? undefined,
            actorCid: this.actorCid?.trim() || undefined,
            from: this.toIso(this.fromDate),
            to: this.toIso(this.toDate, true),
            limit: this.rows,
            offset: this.first,
        };
        this.auditLogService.GetAuditLogs(query).subscribe({
            next: (res) => {
                const rows = res.rows || [];
                // Client-side fallback if the API ignores excludeEntityType.
                this.logs = hideCorrectionRequests
                    ? rows.filter(
                          (log) => log.entityType !== CORRECTION_REQUEST_ENTITY
                      )
                    : rows;
                this.total = res.count || 0;
                this.loading = false;
            },
            error: (err) => {
                this.loading = false;
                this.messageService.add({
                    severity: 'error',
                    summary: 'Could not load audit log',
                    detail:
                        err?.status === 403
                            ? 'You do not have permission to view the audit log.'
                            : 'Failed to load audit log. Please try again.',
                });
            },
        });
    }

    applyFilters(): void {
        this.first = 0;
        this.fetch();
    }

    clearFilters(): void {
        this.selectedEntityType = null;
        this.selectedAction = null;
        this.actorCid = '';
        this.fromDate = null;
        this.toDate = null;
        this.hideCorrectionRequests = true;
        this.first = 0;
        this.fetch();
    }

    onHideCorrectionRequestsChange(): void {
        if (
            this.hideCorrectionRequests &&
            this.selectedEntityType === CORRECTION_REQUEST_ENTITY
        ) {
            this.selectedEntityType = null;
        }
        this.applyFilters();
    }

    onEntityTypeChange(): void {
        if (this.selectedEntityType === CORRECTION_REQUEST_ENTITY) {
            this.hideCorrectionRequests = false;
        }
    }

    private shouldHideCorrectionRequests(): boolean {
        return (
            this.hideCorrectionRequests &&
            this.selectedEntityType !== CORRECTION_REQUEST_ENTITY
        );
    }

    actorLabel(log: AuditLogDto): string {
        return log.actorName || 'anonymous';
    }

    changedFieldsLabel(log: AuditLogDto): string {
        if (!log.changedFields || log.changedFields.length === 0) {
            return '—';
        }
        return log.changedFields.join(', ');
    }

    actionSeverity(
        action: string
    ): 'success' | 'info' | 'danger' | 'warning' | 'secondary' {
        switch (action) {
            case 'CREATE':
                return 'success';
            case 'UPDATE':
                return 'info';
            case 'DELETE':
                return 'danger';
            case 'REVERT':
                return 'warning';
            default:
                return 'secondary';
        }
    }

    prettyJson(value: unknown): string {
        if (value === null || value === undefined) {
            return '—';
        }
        try {
            return JSON.stringify(value, null, 2);
        } catch {
            return String(value);
        }
    }

    private toIso(d: Date | null, endOfDay = false): string | undefined {
        if (!d) {
            return undefined;
        }
        const date = new Date(d);
        if (endOfDay) {
            date.setHours(23, 59, 59, 999);
        } else {
            date.setHours(0, 0, 0, 0);
        }
        return date.toISOString();
    }
}
