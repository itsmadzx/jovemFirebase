import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular/lazy';

import { CompartilhadoModule } from '../../compartilhado/compartilhado.module';
import { PremiumPageRoutingModule } from './premium-routing.module';
import { PremiumPage } from './premium.page';

@NgModule({
  imports: [CommonModule, FormsModule, IonicModule, CompartilhadoModule, PremiumPageRoutingModule],
  declarations: [PremiumPage]
})
export class PremiumPageModule {}
