import { Injectable, inject, signal } from '@angular/core';
import { Auth, authState } from '@angular/fire/auth';
import {
  Firestore, collection, deleteDoc, doc, onSnapshot, setDoc, updateDoc
} from '@angular/fire/firestore';

import { AtividadeService } from './atividade.service';
import { ItemCatalogo, TipoItem } from './item';

export type StatusFavorito = 'interesse' | 'andamento' | 'concluido';

export interface Favorito {
  item: ItemCatalogo;
  status: StatusFavorito;
  nota: string;
  salvoEm: number;
}

export const NOMES_STATUS: Record<TipoItem, Record<StatusFavorito, string>> = {
  curso: { interesse: 'Tenho interesse', andamento: 'Estou fazendo', concluido: 'Concluído' },
  vaga: { interesse: 'Tenho interesse', andamento: 'Tenho interesse', concluido: 'Finalizada' }
};

// Não há como saber se a pessoa se candidatou, então vagas não têm esse estado
export const SITUACOES: Record<TipoItem, StatusFavorito[]> = {
  curso: ['interesse', 'andamento', 'concluido'],
  vaga: ['interesse', 'concluido']
};

// Favoritos salvos em usuarios/{uid}/favoritos
@Injectable({
  providedIn: 'root'
})
export class FavoritosService {

  private auth = inject(Auth);
  private firestore = inject(Firestore);
  private atividades = inject(AtividadeService);
  private parar?: () => void;

  readonly lista = signal<Favorito[]>([]);
  readonly erro = signal('');

  constructor() {
    authState(this.auth).subscribe(usuario => {
      this.parar?.();
      this.parar = undefined;
      this.lista.set([]);
      this.erro.set('');

      if (!usuario) {
        return;
      }

      this.parar = onSnapshot(
        collection(this.firestore, `usuarios/${usuario.uid}/favoritos`),
        resultado => this.lista.set(
          resultado.docs
            .map(registro => registro.data() as Favorito)
            .map(f => SITUACOES[f.item.tipo].includes(f.status) ? f : { ...f, status: 'interesse' as const })
            .sort((a, b) => b.salvoEm - a.salvoEm)
        ),
        erro => {
          console.error('Erro ao ler favoritos:', erro);
          this.erro.set('Não foi possível carregar seus favoritos.');
        }
      );
    });
  }

  buscar(id: string): Favorito | undefined {
    return this.lista().find(favorito => favorito.item.id === id);
  }

  alternar(item: ItemCatalogo): void {
    const atual = this.buscar(item.id);

    if (atual) {
      this.gravar(deleteDoc(this.referencia(item.id)));
      this.avisar(item, 'Favorito removido', `Você removeu "${item.titulo}" dos favoritos.`);
      return;
    }

    // O banco não aceita campos "undefined"
    const copia = JSON.parse(JSON.stringify(item)) as ItemCatalogo;

    this.gravar(setDoc(this.referencia(item.id), {
      item: copia,
      status: 'interesse',
      nota: '',
      salvoEm: Date.now()
    }));
    this.avisar(item, 'Novo favorito', `Você favoritou "${item.titulo}".`);
  }

  mudarStatus(item: ItemCatalogo, status: StatusFavorito): void {
    this.gravar(updateDoc(this.referencia(item.id), { status }));
    this.avisar(item, 'Situação atualizada',
      `"${item.titulo}" agora está como "${NOMES_STATUS[item.tipo][status]}".`);
  }

  salvarNota(item: ItemCatalogo, nota: string): void {
    this.gravar(updateDoc(this.referencia(item.id), { nota: nota.trim() }));
    this.avisar(item, 'Anotação salva', `Você anotou algo em "${item.titulo}".`);
  }

  private referencia(id: string) {
    const uid = this.auth.currentUser?.uid;
    if (!uid) {
      throw new Error('sem-login');
    }
    return doc(this.firestore, `usuarios/${uid}/favoritos/${id}`);
  }

  private gravar(operacao: Promise<unknown>): void {
    this.erro.set('');
    operacao.catch(erro => {
      console.error('Erro ao salvar favorito:', erro);
      this.erro.set('Não foi possível salvar. Verifique a conexão e as regras do banco.');
    });
  }

  private avisar(item: ItemCatalogo, titulo: string, texto: string): void {
    this.atividades.registrar({
      titulo,
      texto,
      icone: 'coracao',
      rota: item.tipo === 'curso' ? '/cursos' : '/vagas',
      parametros: { item: item.id }
    });
  }
}
