import { Component, Input } from '@angular/core';

// Ícones desenhados no próprio app
@Component({
  selector: 'app-icone',
  templateUrl: './icone.component.html',
  styleUrls: ['./icone.component.scss'],
  standalone: false,
})
export class IconeComponent {
  @Input() nome = '';
  @Input() cheio = false;
}
