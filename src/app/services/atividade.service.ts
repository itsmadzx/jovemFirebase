import { Injectable, computed, inject, signal } from '@angular/core';
import { Auth, authState } from '@angular/fire/auth';
import {
  Firestore, addDoc, collection, doc, limit, onSnapshot, orderBy, query, setDoc, writeBatch
} from '@angular/fire/firestore';

import { OfensivaService } from './ofensiva.service';

export interface NovaAtividade {
  titulo: string;
  texto: string;
  icone: string;
  rota: string;                          // tela aberta ao tocar na notificação
  parametros?: Record<string, string>;
}

export interface Atividade extends NovaAtividade {
  id: string;
  lida: boolean;
  criadoEm: number;
}

// Histórico de ações salvo em usuarios/{uid}/atividades
@Injectable({
  providedIn: 'root'
})
export class AtividadeService {

  private auth = inject(Auth);
  private firestore = inject(Firestore);
  private ofensiva = inject(OfensivaService);
  private parar?: () => void;

  readonly lista = signal<Atividade[]>([]);
  readonly naoLidas = computed(() => this.lista().filter(item => !item.lida).length);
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

      const consulta = query(
        collection(this.firestore, `usuarios/${usuario.uid}/atividades`),
        orderBy('criadoEm', 'desc'),
        limit(50)
      );

      this.parar = onSnapshot(
        consulta,
        resultado => this.lista.set(
          resultado.docs.map(item => ({ ...(item.data() as Omit<Atividade, 'id'>), id: item.id }))
        ),
        erro => {
          console.error('Erro ao ler notificações:', erro);
          this.erro.set('Não foi possível carregar as notificações.');
        }
      );
    });
  }

  // Com "chave", a notificação é atualizada em vez de repetida
  registrar(atividade: NovaAtividade, chave?: string): void {
    const uid = this.auth.currentUser?.uid;
    if (!uid) {
      return;
    }

    // Entrar na conta, sozinho, não acende o foguinho
    if (!['Conta criada', 'Acesso à conta'].includes(atividade.titulo)) {
      this.ofensiva.marcar();
    }

    const caminho = collection(this.firestore, `usuarios/${uid}/atividades`);
    const dados = {
      ...atividade,
      parametros: atividade.parametros ?? {},
      lida: false,
      criadoEm: Date.now()
    };

    const gravacao: Promise<unknown> = chave
      ? setDoc(doc(caminho, chave), dados)
      : addDoc(caminho, dados);

    gravacao.catch(erro => console.error('Erro ao registrar atividade:', erro));
  }

  marcarComoLidas(ids: string[]): void {
    const uid = this.auth.currentUser?.uid;
    if (!uid || !ids.length) {
      return;
    }

    const lote = writeBatch(this.firestore);
    ids.forEach(id => lote.update(doc(this.firestore, `usuarios/${uid}/atividades/${id}`), { lida: true }));
    lote.commit().catch(erro => console.error('Erro ao marcar notificações:', erro));
  }
}
