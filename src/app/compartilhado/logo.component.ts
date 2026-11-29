import { Component } from '@angular/core';

// Marca do app: IMPULSO JOVEM com o foguete
@Component({
  selector: 'app-logo',
  template: `<app-icone nome="foguete"></app-icone><strong>IMPULSO</strong><small>JOVEM</small>`,
  styles: [`
    :host { display: inline-flex; flex-direction: column; align-items: center; line-height: 1; }
    app-icone { font-size: 1.7em; margin-bottom: 2px; }
    strong { font-size: 1.15em; font-weight: 800; letter-spacing: 0.5px; }
    small { margin-top: 2px; padding-left: 0.45em; font-size: 0.68em; font-weight: 600; letter-spacing: 0.45em; opacity: 0.8; }
  `],
  standalone: false,
})
export class LogoComponent {}
