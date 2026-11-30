import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { AvatarViewModule } from '../shared/avatar/avatar-view.module';
import { AbasComponent } from './abas.component';
import { CartaoComponent } from './cartao.component';
import { ConfiguracoesComponent } from './configuracoes.component';
import { ConquistasComponent } from './conquistas.component';
import { DetalheComponent } from './detalhe.component';
import { IconeComponent } from './icone.component';
import { LogoComponent } from './logo.component';
import { OfensivaComponent } from './ofensiva.component';
import { RodapeComponent } from './rodape.component';
import { TopoComponent } from './topo.component';
import { VoltarComponent } from './voltar.component';

const componentes = [
  AbasComponent, CartaoComponent, ConfiguracoesComponent, ConquistasComponent, DetalheComponent,
  IconeComponent, LogoComponent, OfensivaComponent, RodapeComponent, TopoComponent, VoltarComponent
];

@NgModule({
  imports: [CommonModule, FormsModule, AvatarViewModule],
  declarations: componentes,
  exports: componentes
})
export class CompartilhadoModule {}
