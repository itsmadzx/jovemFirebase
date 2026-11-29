import { Component } from '@angular/core';

@Component({
  selector: 'app-rodape',
  template: `
    <footer>
      <strong>Impulso Jovem</strong>
      <a href="https://mail.google.com/mail/?view=cm&fs=1&to=impulso.jovem4200@gmail.com"
        target="_blank" rel="noopener noreferrer">impulso.jovem4200&#64;gmail.com</a>
      <small>© {{ ano }} Impulso Jovem. Todos os direitos reservados.</small>
    </footer>
  `,
  styles: [`
    footer {
      display: flex; flex-direction: column; align-items: center; gap: 4px;
      margin-top: 36px; padding: 22px 16px; text-align: center;
      border-top: 1px solid var(--app-borda); color: var(--app-texto2);
      font-size: calc(13px * var(--escala-fonte, 1));
    }
    a { color: var(--app-marca); overflow-wrap: anywhere; }
  `],
  standalone: false,
})
export class RodapeComponent {
  readonly ano = new Date().getFullYear();
}
