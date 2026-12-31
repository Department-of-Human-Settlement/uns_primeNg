import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DialogService, DynamicDialogRef } from 'primeng/dynamicdialog';
import { InputGroupModule } from 'primeng/inputgroup';
import { InputTextModule } from 'primeng/inputtext';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import {
    BuildingCorrectionRequestDTO,
    BUILDINGCORRECTIONSTATUSENUM,
} from 'src/app/core/models/bulding-correction.dto';
import { BuildingCorrectionRequestDataService } from 'src/app/core/services/building-correction-request.dataservice';
import { PublicUploadBuildingCorrectionRequestModalComponent } from '../components/public-upload-building-correction-request-modal/public-upload-building-correction-request-modal.component';
import { PublicViewPdfComponent } from '../components/public-view-pdf/public-view-pdf.component';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
@Component({
    selector: 'app-public-home',
    templateUrl: './public-home.component.html',
    styleUrls: ['./public-home.component.css'],
    standalone: true,
    imports: [
        CommonModule,
        ButtonModule,
        InputGroupModule,
        InputTextModule,
        FormsModule,
        TableModule,
        TagModule,
        ToastModule,
    ],
    providers: [DialogService, MessageService],
})
export class PublicHomeComponent implements OnInit {
    plotId: string;
    ref: DynamicDialogRef | undefined;
    searched: boolean = false;
    searching: boolean = false;
    searchOwnerCid: string;

    // Snapshot of the plot ID that produced the currently displayed results.
    // Kept separate from `plotId` so editing the input does not mutate the
    // result cards already on screen.
    searchedPlotId: string = '';

    correctionRequests: BuildingCorrectionRequestDTO[] = [];
    correctionRequestEnum = BUILDINGCORRECTIONSTATUSENUM;
    constructor(
        private correctionRequestDataService: BuildingCorrectionRequestDataService,
        private dialogService: DialogService,
        private messageService: MessageService
    ) {}

    ngOnInit() {}

    toUpperCase() {
        this.plotId = (this.plotId || '').toUpperCase();
    }

    getStatusSeverity(
        status: BUILDINGCORRECTIONSTATUSENUM
    ): 'success' | 'warning' | 'danger' | 'secondary' {
        switch (status) {
            case BUILDINGCORRECTIONSTATUSENUM.RESOLVED:
                return 'success';
            case BUILDINGCORRECTIONSTATUSENUM.PENDING:
                return 'warning';
            case BUILDINGCORRECTIONSTATUSENUM.REJECTED:
                return 'danger';
            default:
                return 'secondary';
        }
    }

    /**
     * Remarks coming from the backend can embed bracketed tokens such as
     * "[AI review]" or "[Approved by ...]". Pull those out so they can be
     * rendered as badges, leaving the plain prose behind.
     */
    parseRemarks(remarks?: string): { tags: string[]; text: string } {
        if (!remarks) {
            return { tags: [], text: '' };
        }
        const tags: string[] = [];
        const text = remarks
            .replace(/\[([^\]]+)\]/g, (_match, label) => {
                tags.push((label as string).trim());
                return '';
            })
            .replace(/\s{2,}/g, ' ')
            .trim();
        return { tags, text };
    }

    remarkTagSeverity(
        tag: string
    ): 'success' | 'info' | 'warning' | 'danger' | 'secondary' {
        const t = tag.toLowerCase();
        if (t.includes('ai')) return 'info';
        if (t.includes('approve') || t.includes('resolve')) return 'success';
        if (t.includes('reject') || t.includes('denied')) return 'danger';
        if (t.includes('review') || t.includes('pending')) return 'warning';
        return 'secondary';
    }

    remarkTagIcon(tag: string): string {
        const t = tag.toLowerCase();
        if (t.includes('ai')) return 'pi pi-verified';
        if (t.includes('approve') || t.includes('resolve'))
            return 'pi pi-check';
        if (t.includes('reject') || t.includes('denied')) return 'pi pi-times';
        return 'pi pi-tag';
    }

    getStatusIcon(status: BUILDINGCORRECTIONSTATUSENUM): string {
        switch (status) {
            case BUILDINGCORRECTIONSTATUSENUM.RESOLVED:
                return 'pi pi-check-circle';
            case BUILDINGCORRECTIONSTATUSENUM.PENDING:
                return 'pi pi-clock';
            case BUILDINGCORRECTIONSTATUSENUM.REJECTED:
                return 'pi pi-times-circle';
            default:
                return 'pi pi-info-circle';
        }
    }

    searchStatusByPlotId() {
        if (!this.plotId || !this.searchOwnerCid) {
            this.messageService.add({
                severity: 'warn',
                summary: 'Missing details',
                detail: 'Please enter both the Plot ID and the Owner CID.',
                life: 3000,
            });
            return;
        }

        // Snapshot the search terms so the results stay bound to what was
        // actually queried, not to the live input fields.
        const queriedPlotId = this.plotId.trim();
        const queriedOwnerCid = this.searchOwnerCid.trim();

        this.searching = true;
        this.correctionRequestDataService
            .FindAllByPlotAndOwnerCID(queriedPlotId, queriedOwnerCid)
            .subscribe({
                next: (res) => {
                    this.correctionRequests = res;
                    this.searchedPlotId = queriedPlotId;
                    this.searched = true;
                    this.searching = false;
                },
                error: () => {
                    this.correctionRequests = [];
                    this.searchedPlotId = queriedPlotId;
                    this.searched = true;
                    this.searching = false;
                    this.messageService.add({
                        severity: 'error',
                        summary: 'Something went wrong',
                        detail: 'Could not retrieve request status. Please try again.',
                        life: 3000,
                    });
                },
            });
    }

    openUploadCorrectionRequestModal() {
        this.ref = this.dialogService.open(
            PublicUploadBuildingCorrectionRequestModalComponent,
            {
                header: 'Upload Correction Form',
            }
        );
    }
    openViewCorrectionRequestPdf(
        correctionRequest: BuildingCorrectionRequestDTO
    ) {
        this.ref = this.dialogService.open(PublicViewPdfComponent, {
            header: 'PDF',

            data: {
                ...correctionRequest,
            },
        });
    }
}
