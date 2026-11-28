import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular/lazy';

import { CompartilhadoModule } from '../../compartilhado/compartilhado.module';
import { CurriculoPageRoutingModule } from './curriculo-routing.module';
import { CurriculoPage } from './curriculo.page';

@NgModule({
  imports: [CommonModule, FormsModule, IonicModule, CompartilhadoModule, CurriculoPageRoutingModule],
  declarations: [CurriculoPage]
})
export class CurriculoPageModule {}
