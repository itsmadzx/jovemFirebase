import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastController } from '@ionic/angular/lazy';

import { PLATAFORMAS, Vaga } from '../../services/catalogo';
import { FavoritosService, ItemFavoritavel } from '../../services/favoritos.service';
import { NotificacoesService, tempoRelativo } from '../../services/notificacoes.service';
import { VagasExternasService } from '../../services/vagas-externas.service';

type Fonte = 'todas' | 'plataforma' | 'externa';
type Ordem = 'destaque' | 'recentes' | 'alfabetica';

const PAGINA = 24;

// Pesquisa sem diferenciar maiúsculas nem acentos
function normalizar(texto: string): string {
  return texto.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

// Rótulos pelos quais uma vaga pode ser filtrada
function rotulosDe(vaga: Vaga): string[] {
  return vaga.origem === 'plataforma' ? [vaga.categoria, ...vaga.etiquetas] : [vaga.categoria];
}

function momentoDe(vaga: Vaga): number {
  return vaga.publicadaEm ? Date.parse(vaga.publicadaEm) : 0;
}

@Component({
  selector: 'app-vagas',
  templateUrl: './vagas.page.html',
  styleUrls: ['./vagas.page.scss'],
  standalone: false,
})
export class VagasPage {

  readonly favoritos = inject(FavoritosService);
  readonly notificacoes = inject(NotificacoesService);

  private vagasExternas = inject(VagasExternasService);
  private toastController = inject(ToastController);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  readonly tempo = tempoRelativo;
  readonly esqueletos = [1, 2, 3, 4, 5, 6];

  readonly plataformas = PLATAFORMAS;
  readonly externas = signal<Vaga[]>([]);
  readonly carregandoExternas = signal(false);
  readonly erroExternas = signal(false);
  readonly origemExternas = signal<'rede' | 'cache' | 'cache-antigo' | null>(null);
  readonly atualizadoEm = signal<number | null>(null);

  // Filtros
  readonly pesquisa = signal('');
  readonly fonte = signal<Fonte>('todas');
  readonly categoria = signal('todas');
  readonly contrato = signal('todos');
  readonly somenteBrasil = signal(true);
  readonly somenteIniciante = signal(false);
  readonly somenteFavoritos = signal(false);
  readonly ordem = signal<Ordem>('destaque');
  readonly filtrosAbertos = signal(false);
  readonly limite = signal(PAGINA);

  // Pop-up de detalhes
  readonly detalhe = signal<Vaga | null>(null);
  readonly modalAberto = signal(false);

  private pendenteAbrir: string | null = null;

  readonly todas = computed(() => [...this.plataformas, ...this.externas()]);

  readonly base = computed(() => {
    const fonte = this.fonte();
    return this.todas().filter(vaga => fonte === 'todas' || vaga.origem === fonte);
  });

  readonly categorias = computed(() => {
    const contagem = new Map<string, number>();
    this.base().forEach(vaga => rotulosDe(vaga).forEach(rotulo => contagem.set(rotulo, (contagem.get(rotulo) ?? 0) + 1)));

    return [...contagem.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR'))
      .map(([nome, total]) => ({ nome, total }));
  });

  readonly contratos = computed(() =>
    [...new Set(this.externas().map(vaga => vaga.contrato).filter((valor): valor is string => !!valor))]
      .sort((a, b) => a.localeCompare(b, 'pt-BR'))
  );

  readonly filtrosAtivos = computed(() =>
    (this.somenteBrasil() ? 0 : 1) +
    (this.somenteIniciante() ? 1 : 0) +
    (this.somenteFavoritos() ? 1 : 0) +
    (this.contrato() !== 'todos' ? 1 : 0)
  );

  readonly temFiltro = computed(() =>
    this.filtrosAtivos() > 0 ||
    this.categoria() !== 'todas' ||
    this.fonte() !== 'todas' ||
    this.pesquisa().trim() !== ''
  );

  readonly filtradas = computed(() => {
    const texto = normalizar(this.pesquisa().trim());
    const categoria = this.categoria();
    const contrato = this.contrato();

    const lista = this.base().filter(vaga => {
      if (categoria !== 'todas' && !rotulosDe(vaga).includes(categoria)) {
        return false;
      }
      if (this.somenteBrasil() && vaga.origem === 'externa' && !vaga.abertaBrasil) {
        return false;
      }
      if (this.somenteIniciante() && vaga.nivel !== 'iniciante') {
        return false;
      }
      if (contrato !== 'todos' && vaga.contrato !== contrato) {
        return false;
      }
      if (this.somenteFavoritos() && !this.favoritos.ehFavorito('vaga', vaga.id)) {
        return false;
      }
      if (!texto) {
        return true;
      }

      const conteudo = normalizar(
        `${vaga.titulo} ${vaga.empresa} ${vaga.categoria} ${vaga.etiquetas.join(' ')} ${vaga.local} ${vaga.descricao.slice(0, 400)}`
      );
      return texto.split(/\s+/).every(parte => conteudo.includes(parte));
    });

    return this.ordenar(lista);
  });

  readonly visiveis = computed(() => this.filtradas().slice(0, this.limite()));

  constructor() {
    // Mudou algum filtro: volta para a primeira "página" da lista
    effect(() => {
      this.pesquisa();
      this.fonte();
      this.categoria();
      this.contrato();
      this.somenteBrasil();
      this.somenteIniciante();
      this.somenteFavoritos();
      this.ordem();
      untracked(() => this.limite.set(PAGINA));
    });

    // A categoria escolhida pode deixar de existir ao trocar a fonte
    effect(() => {
      const atual = this.categoria();
      if (atual !== 'todas' && !this.categorias().some(item => item.nome === atual)) {
        untracked(() => this.categoria.set('todas'));
      }
    });

    // Vindo de uma notificação ou do perfil: abre direto o pop-up da vaga
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe(params => {
      const id = params.get('abrir');
      if (!id) {
        return;
      }

      this.pendenteAbrir = id;
      setTimeout(() => this.tentarAbrirPendente(), 350);

      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { abrir: null },
        queryParamsHandling: 'merge',
        replaceUrl: true
      });
    });

    this.carregarExternas();
  }

  async carregarExternas(forcar = false): Promise<void> {
    if (this.carregandoExternas()) {
      return;
    }

    this.carregandoExternas.set(true);
    this.erroExternas.set(false);

    try {
      const resultado = await this.vagasExternas.carregar(forcar);

      this.externas.set(resultado.vagas);
      this.origemExternas.set(resultado.origem);
      this.atualizadoEm.set(resultado.atualizadoEm);

      if (forcar && resultado.origem === 'cache') {
        await this.avisar('A lista já está atualizada. Tente de novo em alguns minutos.', 'medium');
      }
    } catch {
      this.erroExternas.set(true);
    } finally {
      this.carregandoExternas.set(false);
      this.tentarAbrirPendente();
    }
  }

  ehFavorito(vaga: Vaga): boolean {
    return this.favoritos.ehFavorito('vaga', vaga.id);
  }

  icone(vaga: Vaga): string {
    if (vaga.origem === 'externa') {
      return 'laptop-outline';
    }

    switch (vaga.categoria) {
      case 'Estágio':
        return 'school-outline';
      case 'Tecnologia':
        return 'laptop-outline';
      case 'Programa público':
        return 'business-outline';
      default:
        return 'briefcase-outline';
    }
  }

  quando(vaga: Vaga): string {
    if (vaga.origem !== 'externa' || !vaga.publicadaEm) {
      return 'Plataforma de vagas';
    }

    const relativo = tempoRelativo(momentoDe(vaga));
    return /^\d/.test(relativo) ? `Publicada em ${relativo}` : `Publicada ${relativo.toLowerCase()}`;
  }

  abrir(vaga: Vaga): void {
    this.detalhe.set(vaga);
    this.modalAberto.set(true);
  }

  fechar(): void {
    this.modalAberto.set(false);
  }

  mostrarMais(): void {
    this.limite.update(valor => valor + PAGINA);
  }

  limparFiltros(): void {
    this.pesquisa.set('');
    this.fonte.set('todas');
    this.categoria.set('todas');
    this.contrato.set('todos');
    this.somenteBrasil.set(true);
    this.somenteIniciante.set(false);
    this.somenteFavoritos.set(false);
  }

  async alternarFavorito(vaga: Vaga): Promise<void> {
    const anterior = this.favoritos.buscar('vaga', vaga.id);

    try {
      const { favoritado, concluido } = this.favoritos.alternar(this.paraFavorito(vaga));

      concluido.catch(erro => {
        console.error('Erro ao salvar favorito:', erro);
        this.avisar('Não foi possível salvar nos favoritos. Tente de novo.', 'danger');
      });

      if (favoritado) {
        await this.avisar('Vaga salva nos seus favoritos.', 'success', 'heart');
      } else if (anterior) {
        await this.avisarComDesfazer('Vaga removida dos favoritos.', () => this.favoritos.restaurar(anterior));
      }
    } catch (erro) {
      console.error('Erro ao favoritar:', erro);
      await this.avisar('Entre na sua conta para salvar favoritos.', 'warning');
    }
  }

  saibaMais(vaga: Vaga): void {
    window.open(vaga.link, '_blank', 'noopener,noreferrer');

    this.notificacoes.registrar({
      tipo: 'acesso',
      icone: 'open-outline',
      titulo: 'Você abriu uma vaga',
      mensagem: `Você acessou "${vaga.titulo}" em ${vaga.fonte}.`,
      rota: '/vagas',
      params: { abrir: vaga.id }
    });
  }

  private tentarAbrirPendente(): void {
    const id = this.pendenteAbrir;
    if (!id) {
      return;
    }

    const vaga = this.todas().find(item => item.id === id);
    if (vaga) {
      this.pendenteAbrir = null;
      this.abrir(vaga);
      return;
    }

    // Vaga externa ainda carregando: tenta de novo quando a lista chegar
    if (this.carregandoExternas()) {
      return;
    }

    this.pendenteAbrir = null;
    this.avisar('Essa vaga não está mais na lista. Ela pode ter sido encerrada.', 'warning');
  }

  private ordenar(lista: Vaga[]): Vaga[] {
    const copia = [...lista];

    switch (this.ordem()) {
      case 'alfabetica':
        return copia.sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR'));
      case 'recentes':
        return copia.sort((a, b) => momentoDe(b) - momentoDe(a));
      default:
        // Plataformas primeiro (na ordem do catálogo), depois as vagas abertas, das mais novas para as mais antigas
        return copia.sort((a, b) => {
          if (a.origem !== b.origem) {
            return a.origem === 'plataforma' ? -1 : 1;
          }
          return a.origem === 'externa' ? momentoDe(b) - momentoDe(a) : 0;
        });
    }
  }

  private paraFavorito(vaga: Vaga): ItemFavoritavel {
    return {
      tipo: 'vaga',
      itemId: vaga.id,
      titulo: vaga.titulo,
      organizacao: vaga.empresa,
      categoria: vaga.categoria,
      local: vaga.local,
      link: vaga.link,
      origem: vaga.origem === 'externa' ? 'remotive' : 'plataforma'
    };
  }

  private async avisar(message: string, color: string, icon?: string): Promise<void> {
    const toast = await this.toastController.create({ message, color, icon, duration: 2400, position: 'bottom' });
    await toast.present();
  }

  private async avisarComDesfazer(message: string, desfazer: () => void): Promise<void> {
    const toast = await this.toastController.create({
      message,
      color: 'dark',
      duration: 4500,
      position: 'bottom',
      buttons: [{ text: 'Desfazer', handler: desfazer }]
    });
    await toast.present();
  }
}
