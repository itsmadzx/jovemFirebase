import { Component, inject, signal } from '@angular/core';
import { NavController } from '@ionic/angular/lazy';

import { OfensivaService } from '../../services/ofensiva.service';
import { PRECOS, Plano, PremiumService } from '../../services/premium.service';

@Component({
  selector: 'app-premium',
  templateUrl: './premium.page.html',
  styleUrls: ['./premium.page.scss'],
  standalone: false,
})
export class PremiumPage {

  premium = inject(PremiumService);
  private nav = inject(NavController);

  ofensiva = inject(OfensivaService);

  readonly beneficios = [
    { icone: 'balao', texto: 'Chat com o Lumi com limite maior: 100 mensagens por dia.' },
    { icone: 'bussola', texto: 'Testes vocacionais mais precisos: 2 testes extras, com 40 perguntas ou mais e resultado detalhado.' },
    { icone: 'sorrir', texto: 'Avatar personalizado: cabelo, roupas e estilo.' }
  ];

  readonly escolhido = signal<Plano>('mensal');
  readonly pagando = signal(false);
  readonly ocupado = signal(false);
  readonly aviso = signal('');
  readonly sucesso = signal(false);

  // Dados apenas para a demonstração: ficam na tela e não são salvos nem enviados
  nome = '';
  cartao = '';
  validade = '';
  cvv = '';

  // Preço já com o desconto conquistado pela ofensiva
  preco(plano: Plano): string {
    const cheio = Number(PRECOS[plano].replace(/[^\d,]/g, '').replace(',', '.'));
    return 'R$ ' + (cheio * (100 - this.ofensiva.desconto()) / 100).toFixed(2).replace('.', ',');
  }

  ionViewWillEnter(): void {
    this.fechar();
    this.escolhido.set(this.premium.assinante() ? this.premium.plano() : 'mensal');
  }

  ionViewWillLeave(): void {
    this.fechar();
  }

  preencher(): void {
    this.nome = 'Pessoa de Demonstração';
    this.cartao = '0000 0000 0000 0000';
    this.validade = '12/30';
    this.cvv = '123';
    this.aviso.set('');
  }

  fechar(): void {
    this.pagando.set(false);
    this.sucesso.set(false);
    this.aviso.set('');
    this.nome = this.cartao = this.validade = this.cvv = '';
  }

  async assinar(): Promise<void> {
    if (!this.nome.trim() || !this.cartao.trim() || !this.validade.trim() || !this.cvv.trim()) {
      this.aviso.set('Preencha os campos com dados fictícios para continuar.');
      return;
    }
    await this.gravar(true, () => {
      this.nome = this.cartao = this.validade = this.cvv = '';
      this.sucesso.set(true);
    });
  }

  cancelar(): void {
    if (confirm('Deseja voltar ao plano gratuito?')) {
      this.gravar(false, () => this.aviso.set(''));
    }
  }

  voltar(): void {
    this.nav.navigateBack('/inicio');
  }

  ir(rota: string): void {
    this.fechar();
    this.nav.navigateForward(rota);
  }

  private async gravar(ativo: boolean, depois: () => void): Promise<void> {
    if (this.ocupado()) {
      return;
    }
    this.ocupado.set(true);
    this.aviso.set('');

    try {
      await this.premium.definir(ativo, this.escolhido());
      depois();
    } catch (erro) {
      console.error('Erro ao salvar o plano:', erro);
      this.aviso.set('Não foi possível salvar. Confira a conexão e as regras do banco.');
    } finally {
      this.ocupado.set(false);
    }
  }
}
