import { Injectable, computed, inject, signal } from '@angular/core';
import { Auth, authState } from '@angular/fire/auth';
import { Firestore, doc, onSnapshot, setDoc } from '@angular/fire/firestore';

import { AtividadeService } from './atividade.service';

export type Plano = 'mensal' | 'anual';

export const PRECOS: Record<Plano, string> = { mensal: 'R$ 13,50', anual: 'R$ 97,20' };

// Assinatura de DEMONSTRAÇÃO: nenhum pagamento é feito e nenhum dado de cartão é guardado
@Injectable({ providedIn: 'root' })
export class PremiumService {

  private auth = inject(Auth);
  private firestore = inject(Firestore);
  private atividades = inject(AtividadeService);
  private parar?: () => void;

  private agora = signal(Date.now());

  readonly assinante = signal(false);
  readonly testeAte = signal(0);      // fim do teste grátis (0 = nunca usado)
  readonly emTeste = computed(() => this.testeAte() > this.agora());
  readonly ativo = computed(() => this.assinante() || this.emTeste());
  readonly plano = signal<Plano>('mensal');

  constructor() {
    setInterval(() => this.agora.set(Date.now()), 60000);
    authState(this.auth).subscribe(usuario => {
      this.parar?.();
      this.parar = undefined;
      this.assinante.set(false);
      this.testeAte.set(0);

      if (usuario) {
        this.parar = onSnapshot(doc(this.firestore, `usuarios/${usuario.uid}`), registro => {
          const premium = registro.data()?.['premium'];
          this.agora.set(Date.now());
          this.assinante.set(premium?.ativo === true);
          this.testeAte.set(Number(premium?.testeAte) || 0);
          this.plano.set(premium?.plano === 'anual' ? 'anual' : 'mensal');
        }, erro => console.error('Erro ao ler o plano:', erro));
      }
    });
  }

  // Oferecido a quem mantém a ofensiva; vale uma vez por conta e não cobra nada
  async experimentar(): Promise<void> {
    const uid = this.auth.currentUser?.uid;
    if (!uid || this.testeAte() || this.assinante()) {
      throw new Error('teste-indisponivel');
    }

    await setDoc(doc(this.firestore, `usuarios/${uid}`),
      { premium: { testeAte: Date.now() + 7 * 86400000 } }, { merge: true });

    this.atividades.registrar({
      titulo: 'Teste Premium ativado',
      texto: 'Você ganhou 7 dias de Premium pela sua ofensiva.',
      icone: 'estrela',
      rota: '/premium'
    });
  }

  async definir(ativo: boolean, plano: Plano): Promise<void> {
    const uid = this.auth.currentUser?.uid;
    if (!uid) {
      throw new Error('sem-login');
    }

    await setDoc(doc(this.firestore, `usuarios/${uid}`),
      { premium: { ativo, plano, demonstracao: true, desde: Date.now() } }, { merge: true });

    this.atividades.registrar({
      titulo: ativo ? 'Premium ativado' : 'Premium cancelado',
      texto: ativo ? `Plano ${plano} (demonstração).` : 'Você voltou ao plano gratuito.',
      icone: 'estrela',
      rota: '/premium'
    });
  }
}
