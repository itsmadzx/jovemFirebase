import { Injectable, Injector, computed, inject, runInInjectionContext, signal } from '@angular/core';
import { Auth, authState } from '@angular/fire/auth';
import {
  Firestore,
  addDoc,
  collection,
  collectionData,
  doc,
  limit,
  orderBy,
  query,
  updateDoc,
  writeBatch
} from '@angular/fire/firestore';
import { Observable, catchError, of, switchMap } from 'rxjs';

// Cada ação da pessoa no app vira uma notificação em usuarios/{uid}/notificacoes.
// Ao tocar nela, a pessoa vai para a tela (e o item) onde a alteração aconteceu.
export interface Notificacao {
  id: string;
  tipo: string;
  icone: string;
  titulo: string;
  mensagem: string;
  rota: string;
  params: Record<string, string>;
  lida: boolean;
  criadaEm: number;
}

export type NovaNotificacao = Pick<Notificacao, 'tipo' | 'icone' | 'titulo' | 'mensagem' | 'rota'> & {
  params?: Record<string, string>;
};

const LIMITE = 50;

// "Agora", "há 5 min", "há 3 h", "ontem" ou a data
export function tempoRelativo(momento: number): string {
  const segundos = Math.max(0, Math.round((Date.now() - momento) / 1000));

  if (segundos < 45) {
    return 'Agora';
  }

  const minutos = Math.round(segundos / 60);
  if (minutos < 60) {
    return `há ${minutos} min`;
  }

  const horas = Math.round(minutos / 60);
  if (horas < 24) {
    return `há ${horas} h`;
  }

  const dias = Math.round(horas / 24);
  if (dias === 1) {
    return 'Ontem';
  }
  if (dias < 7) {
    return `há ${dias} dias`;
  }

  return new Date(momento).toLocaleDateString('pt-BR');
}

@Injectable({
  providedIn: 'root'
})
export class NotificacoesService {

  private auth = inject(Auth);
  private firestore = inject(Firestore);
  private injector = inject(Injector);

  readonly lista = signal<Notificacao[]>([]);
  readonly naoLidas = computed(() => this.lista().filter(n => !n.lida).length);

  constructor() {
    authState(this.auth).pipe(
      switchMap(usuario => {
        if (!usuario) {
          return of([] as Notificacao[]);
        }

        return runInInjectionContext(this.injector, () => {
          const consulta = query(
            collection(this.firestore, `usuarios/${usuario.uid}/notificacoes`),
            orderBy('criadaEm', 'desc'),
            limit(LIMITE)
          );

          return (collectionData(consulta, { idField: 'id' }) as Observable<Notificacao[]>).pipe(
            catchError(erro => {
              console.error('Erro ao carregar notificações:', erro);
              return of([] as Notificacao[]);
            })
          );
        });
      })
    ).subscribe(lista => this.lista.set(lista));
  }

  // Não espera a resposta do servidor: a notificação nunca deve travar a ação da pessoa
  registrar(nova: NovaNotificacao): void {
    const uid = this.auth.currentUser?.uid;
    if (!uid) {
      return;
    }

    runInInjectionContext(this.injector, () => {
      addDoc(collection(this.firestore, `usuarios/${uid}/notificacoes`), {
        tipo: nova.tipo,
        icone: nova.icone,
        titulo: nova.titulo,
        mensagem: nova.mensagem,
        rota: nova.rota,
        params: nova.params ?? {},
        lida: false,
        criadaEm: Date.now()
      }).catch(erro => console.error('Erro ao registrar notificação:', erro));
    });
  }

  marcarLida(id: string): void {
    const uid = this.auth.currentUser?.uid;
    if (!uid) {
      return;
    }

    runInInjectionContext(this.injector, () => {
      updateDoc(doc(this.firestore, `usuarios/${uid}/notificacoes/${id}`), { lida: true })
        .catch(erro => console.error('Erro ao marcar notificação:', erro));
    });
  }

  marcarTodasLidas(): void {
    const uid = this.auth.currentUser?.uid;
    const pendentes = this.lista().filter(n => !n.lida);
    if (!uid || pendentes.length === 0) {
      return;
    }

    runInInjectionContext(this.injector, () => {
      const lote = writeBatch(this.firestore);
      pendentes.forEach(n => lote.update(doc(this.firestore, `usuarios/${uid}/notificacoes/${n.id}`), { lida: true }));
      lote.commit().catch(erro => console.error('Erro ao marcar notificações:', erro));
    });
  }

  limpar(): void {
    const uid = this.auth.currentUser?.uid;
    const todas = this.lista();
    if (!uid || todas.length === 0) {
      return;
    }

    runInInjectionContext(this.injector, () => {
      const lote = writeBatch(this.firestore);
      todas.forEach(n => lote.delete(doc(this.firestore, `usuarios/${uid}/notificacoes/${n.id}`)));
      lote.commit().catch(erro => console.error('Erro ao limpar notificações:', erro));
    });
  }
}
