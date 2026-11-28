import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { AvatarViewComponent } from './avatar-view.component';

@NgModule({
  imports: [CommonModule],
  declarations: [AvatarViewComponent],
  exports: [AvatarViewComponent]
})
export class AvatarViewModule {}
