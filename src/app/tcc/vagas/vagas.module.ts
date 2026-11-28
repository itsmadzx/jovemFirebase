import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular/lazy';

import { VagasPageRoutingModule } from './vagas-routing.module';

import { VagasPage } from './vagas.page';
import { CompartilhadoModule } from '../../compartilhado/compartilhado.module';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    CompartilhadoModule,
    VagasPageRoutingModule
  ],
  declarations: [VagasPage]
})
export class VagasPageModule {}
