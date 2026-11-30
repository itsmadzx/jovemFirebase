import { Component, EventEmitter, Input, OnDestroy, Output, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { Atividade, AtividadeService } from '../services/atividade.service';
import { OfensivaService } from '../services/ofensiva.service';
import { PreferenciasService } from '../services/preferencias.service';
import { UsuarioService } from '../services/usuario.service';

function saudar(hora: number): string {
  return hora >= 5 && hora < 12 ? 'Bom dia' : hora >= 12 && hora < 18 ? 'Boa tarde' : 'Boa noite';
}

// Barra do topo: foto, saudação pelo horário do aparelho e notificações
@Component({
  selector: 'app-topo',
  templateUrl: './topo.component.html',
  styleUrls: ['./topo.component.scss'],
  standalone: false,
})
export class TopoComponent implements OnDestroy {

  @Input() voltar = false;
  @Input() ofensiva = false;    // o foguinho aparece só na tela inicial
  @Output() retorno = new EventEmitter<void>();    // quando a tela decide o que o voltar faz

  usuarios = inject(UsuarioService);
  atividades = inject(AtividadeService);
  sequencia = inject(OfensivaService);
  private preferencias = inject(PreferenciasService);
  private router = inject(Router);

  readonly saudacao = signal(saudar(new Date().getHours()));
  readonly aberto = signal(false);
  readonly vendoOfensiva = signal(false);

  private relogio = setInterval(() => this.saudacao.set(saudar(new Date().getHours())), 30000);

  nome(): string {
    return this.usuarios.dadosBasicos().nome.split(' ')[0] || 'por aqui';
  }

  perfil(): void {
    this.router.navigate(['/perfil']);
  }

  abrir(atividade: Atividade): void {
    this.atividades.marcarComoLidas([atividade.id]);
    this.aberto.set(false);

    if (atividade.parametros?.['acessibilidade']) {
      this.preferencias.painelAberto.set(true);
    } else {
      this.router.navigate([atividade.rota], { queryParams: atividade.parametros });
    }
  }

  marcarTodas(): void {
    this.atividades.marcarComoLidas(
      this.atividades.lista().filter(item => !item.lida).map(item => item.id));
  }

  quando(momento: number): string {
    return new Date(momento).toLocaleString('pt-BR', {
      day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'
    });
  }

  ngOnDestroy(): void {
    clearInterval(this.relogio);
  }
}
