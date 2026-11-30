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
          <button type="button" [class.ativa]="atual() === aba.rota" [title]="aba.nome" [attr.aria-label]="aba.nome"
            [attr.aria-current]="atual() === aba.rota ? 'page' : null" (click)="ir(aba.rota)">
            <app-icone [nome]="aba.icone"></app-icone>
          </button>
        }
      </nav>
    }
  `,
  styles: [`
    nav {
      position: fixed; z-index: 900; left: 0; right: 0; margin: 0 auto;
      bottom: calc(12px + env(safe-area-inset-bottom, 0px));
      width: min(520px, calc(100% - 28px)); height: 66px; box-sizing: border-box; padding: 0 8px;
      display: flex; align-items: center; justify-content: space-around;
      border: 1px solid var(--app-borda); border-radius: 40px; background: var(--app-card);
      box-shadow: var(--sombra-elevada);
    }
    button {
      width: 52px; height: 48px; display: grid; place-items: center; padding: 0; border: none; border-radius: 24px;
      background: transparent; color: var(--app-texto2); cursor: pointer; transition: background 0.2s ease;
    }
    app-icone { font-size: 28px; }
    .ativa { background: var(--app-lilas-claro); color: var(--app-destaque, var(--app-marca)); }
  `],
  standalone: false,
})
export class AbasComponent implements OnDestroy {

  private router = inject(Router);

  readonly abas = [
    { rota: '/inicio', nome: 'Início', icone: 'casa' },
    { rota: '/cursos', nome: 'Cursos', icone: 'aluno' },
    { rota: '/vagas', nome: 'Vagas', icone: 'maleta' },
    { rota: '/chatbot', nome: 'Lumi', icone: 'balao' },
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
