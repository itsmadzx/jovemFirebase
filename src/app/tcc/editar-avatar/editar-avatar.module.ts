import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular/lazy';

import { CompartilhadoModule } from '../../compartilhado/compartilhado.module';
import { AvatarViewModule } from '../../shared/avatar/avatar-view.module';
import { EditarAvatarPageRoutingModule } from './editar-avatar-routing.module';

import { EditarAvatarPage } from './editar-avatar.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    AvatarViewModule,
    CompartilhadoModule,
    EditarAvatarPageRoutingModule
  ],
  declarations: [EditarAvatarPage]
})
export class EditarAvatarPageModule {}
