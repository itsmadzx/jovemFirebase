import { ChangeDetectorRef, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastController } from '@ionic/angular/lazy';

import {
  Favorito,
  FavoritosService,
  OrdemFavoritos,
  STATUS_POR_TIPO,
  StatusFavorito,
  TipoFavorito
} from '../../services/favoritos.service';
import { tempoRelativo } from '../../services/notificacoes.service';
import { UsuarioService } from '../../services/usuario.service';

type Aba = 'cursos' | 'vagas';

@Component({
  selector: 'app-perfil',
  templateUrl: './perfil.page.html',
  styleUrls: ['./perfil.page.scss'],
  standalone: false,
})
export class PerfilPage {

  readonly favoritos = inject(FavoritosService);

  private usuarioService = inject(UsuarioService);
  private toastController = inject(ToastController);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  readonly tempo = tempoRelativo;

  nome = '';
  email = '';

  // Favoritos
  readonly aba = signal<Aba>('cursos');
  readonly ordem = signal<OrdemFavoritos>('recentes');
  readonly filtroStatus = signal<'todos' | StatusFavorito>('todos');
  readonly notaAberta = signal<string | null>(null);
  readonly itemDestaque = signal<string | null>(null);

  readonly tipoAtual = computed<TipoFavorito>(() => this.aba() === 'cursos' ? 'curso' : 'vaga');
  readonly opcoesStatus = computed(() => STATUS_POR_TIPO[this.tipoAtual()]);

  readonly daAba = computed(() => this.favoritos.lista().filter(favorito => favorito.tipo === this.tipoAtual()));

  readonly contagemStatus = computed(() => {
    const contagem: Record<string, number> = {};
    this.daAba().forEach(favorito => contagem[favorito.status] = (contagem[favorito.status] ?? 0) + 1);
    return contagem;
  });

  readonly lista = computed(() => {
    const status = this.filtroStatus();
    const filtrada = this.daAba().filter(favorito => status === 'todos' || favorito.status === status);
    return this.favoritos.ordenar(filtrada, this.ordem());
  });

  constructor() {
    // Vindo de uma notificação ou da página de cursos/vagas: abre a aba certa e destaca o item
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe(params => {
      const aba = params.get('aba');
      if (aba === 'cursos' || aba === 'vagas') {
        this.mudarAba(aba);
      }

      const item = params.get('item');
      if (item) {
        this.destacar(item);
      }
    });
  }

  async ionViewWillEnter() {
    this.mostrar(this.usuarioService.dadosBasicos());

    try {
      this.mostrar(await this.usuarioService.obterPerfil());
    } catch (erro) {
      console.error('Erro ao carregar perfil:', erro);
    }
  }

  private mostrar(dados: { nome: string; email: string }) {
    this.nome = dados.nome;
    this.email = dados.email;
    this.cdr.detectChanges();
  }

  mudarAba(aba: Aba): void {
    this.aba.set(aba);
    this.filtroStatus.set('todos');
    this.notaAberta.set(null);
  }

  mudarStatus(favorito: Favorito, status: StatusFavorito): void {
    this.favoritos.mudarStatus(favorito, status);
  }

  async remover(favorito: Favorito): Promise<void> {
    try {
      const removido = this.favoritos.remover(favorito.id);

      const toast = await this.toastController.create({
        message: favorito.tipo === 'curso' ? 'Curso removido dos favoritos.' : 'Vaga removida dos favoritos.',
        color: 'dark',
        duration: 4500,
        position: 'bottom',
        buttons: removido ? [{ text: 'Desfazer', handler: () => this.favoritos.restaurar(removido) }] : []
      });
      await toast.present();
    } catch (erro) {
      console.error('Erro ao remover favorito:', erro);
    }
  }

  alternarNota(favorito: Favorito): void {
    if (this.notaAberta() === favorito.id) {
      this.notaAberta.set(null);
      return;
    }

    this.notaAberta.set(favorito.id);
    setTimeout(() => document.getElementById(`nota-${favorito.id}`)?.focus(), 60);
  }

  salvarNota(favorito: Favorito, texto: string): void {
    this.favoritos.salvarNota(favorito, texto);
  }

  verDetalhes(favorito: Favorito): void {
    this.router.navigate([favorito.tipo === 'curso' ? '/cursos' : '/vagas'], {
      queryParams: { abrir: favorito.itemId }
    });
  }

  abrirLink(favorito: Favorito): void {
    window.open(favorito.link, '_blank', 'noopener,noreferrer');
  }

  corDoStatus(favorito: Favorito): string {
    return STATUS_POR_TIPO[favorito.tipo].find(opcao => opcao.valor === favorito.status)?.cor ?? '#6964fa';
  }

  private destacar(id: string): void {
    this.itemDestaque.set(id);

    setTimeout(() => {
      document.getElementById(`fav-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 450);

    setTimeout(() => {
      if (this.itemDestaque() === id) {
        this.itemDestaque.set(null);
      }
    }, 4500);
  }

}
