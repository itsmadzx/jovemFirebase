import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { CartaoComponent } from './cartao.component';
import { DetalheComponent } from './detalhe.component';
import { IconeComponent } from './icone.component';
import { VoltarComponent } from './voltar.component';

const componentes = [CartaoComponent, DetalheComponent, IconeComponent, VoltarComponent];

@NgModule({
  imports: [CommonModule, FormsModule],
  declarations: componentes,
  exports: componentes
})
export class CompartilhadoModule {}
