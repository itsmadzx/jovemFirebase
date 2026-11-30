import { Component, EventEmitter, Output, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { MINIMO_OFENSIVA, OfensivaService } from '../services/ofensiva.service';
import { PremiumService } from '../services/premium.service';

// Janela do foguinho: dias de ofensiva, o Lumi e a oferta de teste do Premium
@Component({
  selector: 'app-ofensiva',
  template: `
    <div class="ij-fundo" (click)="fechar.emit()"></div>
    <div class="janela ij-modal caixa" role="dialog" aria-modal="true" aria-label="Sua ofensiva">
      <button type="button" class="x" aria-label="Fechar" (click)="fechar.emit()"><app-icone nome="fechar"></app-icone></button>

      <img [src]="'assets/lumi/' + (ofensiva.acesa() ? 'feliz' : 'piscando') + '.png'" alt="Lumi, o mascote do Impulso Jovem">
      <strong class="numero" [class.aceso]="ofensiva.acesa()">{{ ofensiva.dias() }}</strong>
      <h2>{{ ofensiva.dias() === 1 ? 'dia de ofensiva' : 'dias de ofensiva' }}</h2>

      <p>
        @if (ofensiva.acesa()) {
          Que orgulho! Seu foguinho está aceso. Volte amanhã para continuar.
        } @else if (ofensiva.feitaHoje()) {
          Primeiro passo dado! Volte amanhã para acender o foguinho.
        } @else if (ofensiva.dias()) {
          Faça algo no app hoje para não perder sua sequência.
        } @else {
          Favorite uma vaga, converse comigo ou faça um teste para começar.
        }
      </p>

      <section class="oferta" [class.liberada]="ofensiva.dias() >= minimo">
        @if (premium.assinante()) {
          <b>Você já é Premium</b>
          <small>Continue a ofensiva para manter o ritmo.</small>
        } @else if (premium.emTeste()) {
          <b>Teste Premium ativo</b>
          <small>Aproveite até {{ fim() }}.</small>
        } @else if (premium.testeAte()) {
          <b>Gostou do Premium?</b>
          <small>Seu teste grátis terminou.</small>
          <button type="button" class="ij-botao largo" (click)="planos()">Ver planos</button>
        } @else if (ofensiva.dias() >= minimo) {
          <b>Presente da sua ofensiva: 7 dias de Premium grátis</b>
          <small>Sem cartão e sem cobrança.</small>
          <button type="button" class="ij-botao largo" [disabled]="ocupado()" (click)="experimentar()">Experimentar agora</button>
        } @else {
          <b><app-icone nome="cadeado"></app-icone> 7 dias de Premium grátis</b>
          <small>Libera com {{ minimo }} dias seguidos de ofensiva.</small>
        }
        @if (aviso()) { <small role="alert">{{ aviso() }}</small> }
      </section>
    </div>
  `,
  styles: [`
    .caixa { width: min(380px, 92vw); text-align: center; }
    .x { position: absolute; top: 12px; right: 12px; padding: 6px; border: none; background: none; color: var(--app-texto2); font-size: 20px; cursor: pointer; }
    img { width: 130px; height: 130px; object-fit: contain; animation: flutuar 3s ease-in-out infinite; }
    .numero { display: block; font-size: 52px; line-height: 1.1; color: var(--app-texto2); }
    .numero.aceso { color: #f26a0f; }
    h2 { margin: 0; color: var(--app-marca); font-size: calc(18px * var(--escala-fonte, 1)); }
    .oferta {
      display: flex; flex-direction: column; gap: 4px; margin-top: 16px; padding: 14px;
      border: 1px solid var(--app-borda); border-radius: 18px; background: var(--app-realce); box-shadow: var(--sombra-suave);
    }
    .oferta.liberada { border-color: var(--app-contorno); background: var(--app-lilas-claro); }
    b { color: var(--app-marca); font-size: calc(14px * var(--escala-fonte, 1)); }
    small { color: var(--app-texto2); font-size: calc(12px * var(--escala-fonte, 1)); }
    @keyframes flutuar { 50% { transform: translateY(-7px); } }
    @media (prefers-reduced-motion: reduce) { img { animation: none; } }
  `],
  standalone: false,
})
export class OfensivaComponent {

  @Output() fechar = new EventEmitter<void>();

  ofensiva = inject(OfensivaService);
  premium = inject(PremiumService);
  private router = inject(Router);

  readonly minimo = MINIMO_OFENSIVA;
  readonly ocupado = signal(false);
  readonly aviso = signal('');

  fim(): string {
    return new Date(this.premium.testeAte()).toLocaleDateString('pt-BR');
  }

  planos(): void {
    this.fechar.emit();
    this.router.navigate(['/premium']);
  }

  async experimentar(): Promise<void> {
    this.ocupado.set(true);
    this.aviso.set('');
    try {
      await this.premium.experimentar();
    } catch (erro) {
      console.error('Erro ao ativar o teste:', erro);
      this.aviso.set('Não foi possível ativar agora. Tente novamente.');
    } finally {
      this.ocupado.set(false);
    }
  }
}
