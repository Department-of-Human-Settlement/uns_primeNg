import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AdminAuditTrailComponent } from './admin-audit-trail.component';

const routes: Routes = [{ path: '', component: AdminAuditTrailComponent }];

@NgModule({
    imports: [RouterModule.forChild(routes)],
    exports: [RouterModule],
})
export class AdminAuditTrailRoutingModule {}
