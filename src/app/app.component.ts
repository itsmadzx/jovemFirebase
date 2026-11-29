import { Component, inject } from '@angular/core';
import { NavigationEnd, NavigationError, Router } from '@angular/router';
import { filter, take } from 'rxjs';

// Tempo mínimo para a abertura não piscar na tela
const MINIMO = 900;

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: false,
})
export class AppComponent {
  constructor() {
    // A primeira tela só abre depois que o login foi conferido
    inject(Router).events.pipe(
      filter(evento => evento instanceof NavigationEnd || evento instanceof NavigationError),
      take(1)
    ).subscribe(() => setTimeout(() => this.fecharAbertura(), Math.max(250, MINIMO - performance.now())));
  }

  private fecharAbertura(): void {
    const tela = document.getElementById('abertura');
    tela?.classList.add('sumindo');
    setTimeout(() => tela?.remove(), 400);
  }
}
