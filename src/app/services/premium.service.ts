import { Injectable, inject, signal } from '@angular/core';
import { Auth, authState } from '@angular/fire/auth';
import { Firestore, doc, onSnapshot, setDoc } from '@angular/fire/firestore';

import { AtividadeService } from './atividade.service';

export type Plano = 'mensal' | 'anual';

export const PRECOS: Record<Plano, string> = { mensal: 'R$ 13,50', anual: 'R$ 129,90' };

// Assinatura de DEMONSTRAÇÃO: nenhum pagamento é feito e nenhum dado de cartão é guardado
@Injectable({ providedIn: 'root' })
export class PremiumService {

  private auth = inject(Auth);
  private firestore = inject(Firestore);
  private atividades = inject(AtividadeService);
  private parar?: () => void;

  readonly ativo = signal(false);
  readonly plano = signal<Plano>('mensal');

  constructor() {
    authState(this.auth).subscribe(usuario => {
      this.parar?.();
      this.parar = undefined;
      this.ativo.set(false);

      if (usuario) {
        this.parar = onSnapshot(doc(this.firestore, `usuarios/${usuario.uid}`), registro => {
          const premium = registro.data()?.['premium'];
          this.ativo.set(premium?.ativo === true);
          this.plano.set(premium?.plano === 'anual' ? 'anual' : 'mensal');
        }, erro => console.error('Erro ao ler o plano:', erro));
      }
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
