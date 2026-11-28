import { Location } from '@angular/common';
import { Component, inject } from '@angular/core';
import { NavController } from '@ionic/angular/lazy';

// Volta para a tela em que a pessoa estava; sem histórico, vai para o início
@Component({
  selector: 'app-voltar',
  templateUrl: './voltar.component.html',
  styleUrls: ['./voltar.component.scss'],
  standalone: false,
})
export class VoltarComponent {

  private location = inject(Location);
  private nav = inject(NavController);

  voltar(): void {
    const estado = this.location.getState() as { navigationId?: number } | null;

    if ((estado?.navigationId ?? 1) > 1) {
      this.location.back();
    } else {
      this.nav.navigateRoot('/inicio');
    }
  }
}
