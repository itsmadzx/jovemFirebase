import { Injectable, computed, inject, signal } from '@angular/core';
import { Auth, authState } from '@angular/fire/auth';
import { Firestore, doc, onSnapshot, setDoc } from '@angular/fire/firestore';

// Dia no horário do aparelho (AAAA-MM-DD); "atras" volta alguns dias
function dia(atras = 0): string {
  const data = new Date();
  data.setDate(data.getDate() - atras);
  return data.toLocaleDateString('sv-SE');
}

// A ofensiva nasce (vale 1) no terceiro dia seguido de uso
export const DIAS_PARA_NASCER = 3;

// Descontos no Premium que aparecem conforme a ofensiva cresce (demonstração)
export const PROMOCOES = [
  { dias: 7, desconto: 10 },
  { dias: 15, desconto: 20 },
  { dias: 30, desconto: 30 }
];

// Só para apresentar o projeto no computador: abrir /inicio?ofensiva=3
let demonstracao = ['localhost', '127.0.0.1'].includes(location.hostname)
  ? Math.min(365, Math.floor(Number(new URLSearchParams(location.search).get('ofensiva')) || 0))
  : 0;

// Ofensiva: dias seguidos em que a pessoa fez alguma coisa no app
@Injectable({ providedIn: 'root' })
export class OfensivaService {

  private auth = inject(Auth);
  private firestore = inject(Firestore);
  private parar?: () => void;
  private carregado = false;
  private pendente = false;

  private readonly total = signal(0);
  private readonly ultimo = signal('');
  private readonly hoje = signal(dia());

  readonly feitaHoje = computed(() => this.ultimo() === this.hoje());
  // Dias seguidos de uso; a sequência se perde quando passa um dia inteiro sem interação
  readonly seguidos = computed(() => {
    this.hoje();
    return this.ultimo() === dia() || this.ultimo() === dia(1) ? this.total() : 0;
  });
  // Valor da ofensiva: 0 até o terceiro dia seguido, depois cresce um por dia
  readonly dias = computed(() => Math.max(0, this.seguidos() - DIAS_PARA_NASCER + 1));
  // Laranja quando a ofensiva existe e a pessoa interagiu hoje
  readonly acesa = computed(() => this.feitaHoje() && this.dias() > 0);
  readonly desconto = computed(() =>
    PROMOCOES.filter(p => this.dias() >= p.dias).reduce((maior, p) => Math.max(maior, p.desconto), 0));

  constructor() {
    setInterval(() => this.hoje.set(dia()), 60000);

    authState(this.auth).subscribe(usuario => {
      this.parar?.();
      this.parar = undefined;
      this.carregado = false;
      this.pendente = false;
      this.total.set(0);
      this.ultimo.set('');

      if (usuario) {
        this.parar = onSnapshot(doc(this.firestore, `usuarios/${usuario.uid}`), registro => {
          const salvo = registro.data()?.['ofensiva'];
          this.total.set(Number(salvo?.dias) || 0);
          this.ultimo.set(String(salvo?.ultimo ?? ''));
          this.carregado = true;
          if (demonstracao > 0) {
            const dias = demonstracao;
            demonstracao = 0;
            this.pendente = false;
            this.gravar(usuario.uid, dias + DIAS_PARA_NASCER - 1);
          } else if (this.pendente) {
            this.pendente = false;
            this.marcar();
          }
        }, erro => console.error('Erro ao ler a ofensiva:', erro));
      }
    });
  }

  // Chamado quando a pessoa interage com o app; conta uma vez por dia
  marcar(): void {
    const uid = this.auth.currentUser?.uid;
    if (!uid) {
      return;
    }
    if (!this.carregado) {
      this.pendente = true;
      return;
    }
    this.hoje.set(dia());
    if (this.ultimo() === this.hoje()) {
      return;
    }

    const dias = this.ultimo() === dia(1) ? this.total() + 1 : 1;
    this.gravar(uid, dias);
  }

  private gravar(uid: string, dias: number): void {
    this.hoje.set(dia());
    this.total.set(dias);
    this.ultimo.set(this.hoje());
    setDoc(doc(this.firestore, `usuarios/${uid}`), { ofensiva: { dias, ultimo: this.hoje() } }, { merge: true })
      .catch(erro => console.error('Erro ao salvar a ofensiva:', erro));
  }
}
