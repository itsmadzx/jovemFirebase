import { Injectable, Injector, computed, inject, runInInjectionContext, signal } from '@angular/core';
import { Auth, authState } from '@angular/fire/auth';
import {
  Firestore,
  collection,
  collectionData,
  deleteDoc,
  doc,
  orderBy,
  query,
  setDoc,
  updateDoc
} from '@angular/fire/firestore';
import { Observable, catchError, of, switchMap } from 'rxjs';

import { NotificacoesService } from './notificacoes.service';

export type TipoFavorito = 'curso' | 'vaga';

export type StatusFavorito =
  | 'interesse'
  | 'andamento'
  | 'concluido'
  | 'candidatado'
  | 'entrevista'
  | 'descartado';

export interface OpcaoStatus {
  valor: StatusFavorito;
  rotulo: string;
  icone: string;
  cor: string;
}

// Cada tipo de favorito tem seu próprio caminho de status
export const STATUS_POR_TIPO: Record<TipoFavorito, OpcaoStatus[]> = {
  curso: [
    { valor: 'interesse', rotulo: 'Quero fazer', icone: 'flag-outline', cor: '#6964fa' },
    { valor: 'andamento', rotulo: 'Fazendo', icone: 'time-outline', cor: '#0284c7' },
    { valor: 'concluido', rotulo: 'Concluído', icone: 'checkmark-circle-outline', cor: '#059669' }
  ],
  vaga: [
    { valor: 'interesse', rotulo: 'Interessado', icone: 'flag-outline', cor: '#6964fa' },
    { valor: 'candidatado', rotulo: 'Candidatei-me', icone: 'send-outline', cor: '#0284c7' },
    { valor: 'entrevista', rotulo: 'Entrevista', icone: 'chatbubble-outline', cor: '#d97706' },
    { valor: 'descartado', rotulo: 'Descartada', icone: 'close-outline', cor: '#9ca3af' }
  ]
};

export function rotuloDoStatus(tipo: TipoFavorito, status: StatusFavorito): string {
  return STATUS_POR_TIPO[tipo].find(opcao => opcao.valor === status)?.rotulo ?? '';
}

// Dados guardados em usuarios/{uid}/favoritos/{tipo_itemId}
export interface Favorito {
  id: string;
  tipo: TipoFavorito;
  itemId: string;
  titulo: string;
  organizacao: string;
  categoria: string;
  local: string;
  link: string;
  origem: string;
  status: StatusFavorito;
  nota: string;
  salvoEm: number;
  atualizadoEm: number;
}

export type ItemFavoritavel = Pick<
  Favorito,
  'tipo' | 'itemId' | 'titulo' | 'organizacao' | 'categoria' | 'local' | 'link' | 'origem'
>;

export type OrdemFavoritos = 'recentes' | 'alfabetica' | 'status';

const NOTA_MAXIMA = 500;

@Injectable({
  providedIn: 'root'
})
export class FavoritosService {

  private auth = inject(Auth);
  private firestore = inject(Firestore);
  private injector = inject(Injector);
  private notificacoes = inject(NotificacoesService);

  readonly lista = signal<Favorito[]>([]);
  readonly carregado = signal(false);

  private readonly ids = computed(() => new Set(this.lista().map(favorito => favorito.id)));

  readonly total = computed(() => ({
    cursos: this.lista().filter(favorito => favorito.tipo === 'curso').length,
    vagas: this.lista().filter(favorito => favorito.tipo === 'vaga').length
  }));

  constructor() {
    authState(this.auth).pipe(
      switchMap(usuario => {
        this.carregado.set(false);

        if (!usuario) {
          return of([] as Favorito[]);
        }

        return runInInjectionContext(this.injector, () => {
          const consulta = query(
            collection(this.firestore, `usuarios/${usuario.uid}/favoritos`),
            orderBy('salvoEm', 'desc')
          );

          return (collectionData(consulta, { idField: 'id' }) as Observable<Favorito[]>).pipe(
            catchError(erro => {
              console.error('Erro ao carregar favoritos:', erro);
              return of([] as Favorito[]);
            })
          );
        });
      })
    ).subscribe(lista => {
      this.lista.set(lista);
      this.carregado.set(true);
    });
  }

  idDe(tipo: TipoFavorito, itemId: string): string {
    return `${tipo}_${itemId}`.replace(/[^A-Za-z0-9_-]/g, '_');
  }

  ehFavorito(tipo: TipoFavorito, itemId: string): boolean {
    return this.ids().has(this.idDe(tipo, itemId));
  }

  buscar(tipo: TipoFavorito, itemId: string): Favorito | undefined {
    const id = this.idDe(tipo, itemId);
    return this.lista().find(favorito => favorito.id === id);
  }

  // O estado novo vale na hora (o Firestore atualiza a lista local antes de o servidor responder).
  // "concluido" só avisa se a gravação falhou.
  alternar(item: ItemFavoritavel): { favoritado: boolean; concluido: Promise<void> } {
    const existente = this.buscar(item.tipo, item.itemId);

    if (existente) {
      this.remover(existente.id);
      return { favoritado: false, concluido: Promise.resolve() };
    }

    const uid = this.exigirLogin();
    const agora = Date.now();
    const id = this.idDe(item.tipo, item.itemId);

    const favorito: Omit<Favorito, 'id'> = {
      tipo: item.tipo,
      itemId: item.itemId,
      titulo: item.titulo,
      organizacao: item.organizacao,
      categoria: item.categoria,
      local: item.local,
      link: item.link,
      origem: item.origem,
      status: 'interesse',
      nota: '',
      salvoEm: agora,
      atualizadoEm: agora
    };

    const concluido = runInInjectionContext(this.injector, () =>
      setDoc(doc(this.firestore, `usuarios/${uid}/favoritos/${id}`), favorito)
    );

    this.notificacoes.registrar({
      tipo: 'favorito',
      icone: 'heart',
      titulo: item.tipo === 'curso' ? 'Curso favoritado' : 'Vaga favoritada',
      mensagem: `Você salvou "${item.titulo}" nos seus interesses.`,
      rota: '/perfil',
      params: { aba: this.aba(item.tipo), item: id }
    });

    return { favoritado: true, concluido };
  }

  // Devolve o favorito removido para a tela poder oferecer "Desfazer"
  remover(id: string): Favorito | undefined {
    const uid = this.exigirLogin();
    const removido = this.lista().find(favorito => favorito.id === id);

    runInInjectionContext(this.injector, () => {
      deleteDoc(doc(this.firestore, `usuarios/${uid}/favoritos/${id}`))
        .catch(erro => console.error('Erro ao remover favorito:', erro));
    });

    if (removido) {
      this.notificacoes.registrar({
        tipo: 'favorito',
        icone: 'heart-outline',
        titulo: removido.tipo === 'curso' ? 'Curso removido dos favoritos' : 'Vaga removida dos favoritos',
        mensagem: `"${removido.titulo}" saiu dos seus interesses. Toque para ver de novo.`,
        rota: removido.tipo === 'curso' ? '/cursos' : '/vagas',
        params: { abrir: removido.itemId }
      });
    }

    return removido;
  }

  restaurar(favorito: Favorito): void {
    const uid = this.exigirLogin();
    const { id, ...dados } = favorito;

    runInInjectionContext(this.injector, () => {
      setDoc(doc(this.firestore, `usuarios/${uid}/favoritos/${id}`), dados)
        .catch(erro => console.error('Erro ao restaurar favorito:', erro));
    });
  }

  mudarStatus(favorito: Favorito, status: StatusFavorito): void {
    if (favorito.status === status) {
      return;
    }

    this.atualizar(favorito.id, { status });

    this.notificacoes.registrar({
      tipo: 'status',
      icone: 'checkmark-circle-outline',
      titulo: favorito.tipo === 'curso' ? 'Andamento do curso atualizado' : 'Andamento da vaga atualizado',
      mensagem: `"${favorito.titulo}" agora está como "${rotuloDoStatus(favorito.tipo, status)}".`,
      rota: '/perfil',
      params: { aba: this.aba(favorito.tipo), item: favorito.id }
    });
  }

  salvarNota(favorito: Favorito, nota: string): void {
    const texto = nota.trim().slice(0, NOTA_MAXIMA);
    if (texto === favorito.nota) {
      return;
    }

    this.atualizar(favorito.id, { nota: texto });

    this.notificacoes.registrar({
      tipo: 'nota',
      icone: 'create-outline',
      titulo: texto ? 'Nota salva' : 'Nota apagada',
      mensagem: `Você ${texto ? 'atualizou' : 'apagou'} a nota de "${favorito.titulo}".`,
      rota: '/perfil',
      params: { aba: this.aba(favorito.tipo), item: favorito.id }
    });
  }

  ordenar(favoritos: Favorito[], ordem: OrdemFavoritos): Favorito[] {
    const copia = [...favoritos];

    switch (ordem) {
      case 'alfabetica':
        return copia.sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR'));
      case 'status':
        return copia.sort((a, b) => this.posicaoDoStatus(a) - this.posicaoDoStatus(b) || b.salvoEm - a.salvoEm);
      default:
        return copia.sort((a, b) => b.salvoEm - a.salvoEm);
    }
  }

  private posicaoDoStatus(favorito: Favorito): number {
    return STATUS_POR_TIPO[favorito.tipo].findIndex(opcao => opcao.valor === favorito.status);
  }

  private atualizar(id: string, mudanca: Partial<Pick<Favorito, 'status' | 'nota'>>): void {
    const uid = this.exigirLogin();

    runInInjectionContext(this.injector, () => {
      updateDoc(doc(this.firestore, `usuarios/${uid}/favoritos/${id}`), { ...mudanca, atualizadoEm: Date.now() })
        .catch(erro => console.error('Erro ao atualizar favorito:', erro));
    });
  }

  private aba(tipo: TipoFavorito): string {
    return tipo === 'curso' ? 'cursos' : 'vagas';
  }

  private exigirLogin(): string {
    const uid = this.auth.currentUser?.uid;
    if (!uid) {
      throw new Error('sem-login');
    }
    return uid;
  }
}
