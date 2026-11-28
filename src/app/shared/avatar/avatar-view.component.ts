import { Component, HostBinding, Input, inject } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

import { AvatarConfig } from './avatar-config';
import { desenharAvatar } from './avatar-desenho';

// Uso: <app-avatar [config]="avatar"></app-avatar>
// Ocupa 100% do elemento pai (que deve ser redondo e com overflow: hidden).
@Component({
  selector: 'app-avatar',
  standalone: false,
  styles: [':host { display: block; width: 100%; height: 100%; }'],
  template: '',
})
export class AvatarViewComponent {

  private sanitizer = inject(DomSanitizer);

  @HostBinding('innerHTML') desenho: SafeHtml = '';

  @Input() set config(valor: Partial<AvatarConfig> | null | undefined) {
    // Seguro: o desenho é montado só com valores das listas fixas do app
    this.desenho = this.sanitizer.bypassSecurityTrustHtml(desenharAvatar(valor));
  }
}
