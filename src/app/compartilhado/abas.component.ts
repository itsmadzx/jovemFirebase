import { Component, OnDestroy, inject, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

// Barra de abas presente em todas as telas (menos login e cadastro)
@Component({
  selector: 'app-abas',
  template: `
    @if (visivel()) {
      <nav aria-label="Navegação principal">
        @for (aba of abas; track aba.rota) {
          <button type="button" [class.ativa]="atual() === aba.rota"
            [attr.aria-current]="atual() === aba.rota ? 'page' : null" (click)="ir(aba.rota)">
            <app-icone [nome]="aba.icone"></app-icone>
            <span>{{ aba.nome }}</span>
          </button>
        }
      </nav>
    }
  `,
  styles: [`
    nav {
      position: fixed; z-index: 900; left: 0; right: 0; bottom: 0; height: 74px;
      display: flex; justify-content: center;
      border-radius: 26px 26px 0 0; border-top: 1px solid var(--app-borda);
      background: var(--app-card);
      box-shadow: 0 -4px 10px rgba(30, 35, 120, 0.08), 0 -14px 34px rgba(30, 35, 120, 0.16);
    }
    button {
      flex: 1; max-width: 150px; min-width: 0;
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px;
      border: none; background: none; color: var(--app-texto2);
      font-family: inherit; font-size: calc(12px * min(var(--escala-fonte, 1), 1.2)); font-weight: 600; cursor: pointer;
    }
    app-icone { font-size: 25px; transition: transform 0.2s ease; }
    .ativa { color: var(--app-marca); }
    .ativa app-icone { transform: translateY(-3px) scale(1.15); }
  `],
  standalone: false,
})
export class AbasComponent implements OnDestroy {

  private router = inject(Router);

  readonly abas = [
    { rota: '/inicio', nome: 'Início', icone: 'casa' },
    { rota: '/cursos', nome: 'Cursos', icone: 'curso' },
    { rota: '/vagas', nome: 'Vagas', icone: 'maleta' },
    { rota: '/chatbot', nome: 'Lume', icone: 'chat' },
    { rota: '/perfil', nome: 'Perfil', icone: 'pessoa' }
  ];

  readonly atual = signal('');
  readonly visivel = signal(false);

  private inscricao = this.router.events
    .pipe(filter(evento => evento instanceof NavigationEnd))
    .subscribe(() => this.atualizar());

  constructor() {
    this.atualizar();
  }

  ir(rota: string): void {
    this.router.navigate([rota]);
  }

  private atualizar(): void {
    const rota = this.router.url.split('?')[0];
    const mostrar = !['/', '/login', '/cadastro'].includes(rota);
    this.atual.set(rota);
    this.visivel.set(mostrar);
    document.body.classList.toggle('com-abas', mostrar);
  }

  ngOnDestroy(): void {
    this.inscricao.unsubscribe();
  }
}
