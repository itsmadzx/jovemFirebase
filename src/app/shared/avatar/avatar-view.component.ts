import { Component, Input } from '@angular/core';

import {
  AVATAR_PADRAO,
  AvatarConfig,
  CORES_CABELO,
  CORES_ROUPA,
  OLHOS,
  PELES,
  corDe,
  sanitizarAvatar,
} from './avatar-config';

// Desenha o avatar em SVG. Uso: <app-avatar [config]="avatar"></app-avatar>
// Ele ocupa 100% da largura/altura do elemento pai (que deve ser redondo e com overflow: hidden).
@Component({
  selector: 'app-avatar',
  standalone: false,
  styles: [`
    :host { display: block; width: 100%; height: 100%; }
    svg { display: block; width: 100%; height: 100%; }
  `],
  template: `
<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Avatar">
  <rect width="200" height="200" fill="#E4E3FF"/>

  <!-- cabelo, parte de trás -->
  @switch (c.cabelo) {
    @case ('longo') {
      <path d="M50 88 C44 40 80 28 100 28 C122 28 156 40 150 88 L156 150 C156 165 144 170 138 168 L62 168 C56 170 44 165 44 150 Z" [attr.fill]="corCabelo"/>
    }
    @case ('cacheado') {
      <g [attr.fill]="corCabelo">
        <circle cx="58" cy="72" r="20"/>
        <circle cx="142" cy="72" r="20"/>
        <circle cx="100" cy="38" r="28"/>
        <circle cx="72" cy="46" r="22"/>
        <circle cx="128" cy="46" r="22"/>
        <circle cx="52" cy="100" r="14"/>
        <circle cx="148" cy="100" r="14"/>
      </g>
    }
    @case ('crespo') {
      <circle cx="100" cy="66" r="58" [attr.fill]="corCabelo"/>
    }
    @case ('coque') {
      <circle cx="100" cy="24" r="17" [attr.fill]="corCabelo"/>
    }
    @case ('trancas') {
      <g fill="none" stroke-width="15" stroke-linecap="round" [attr.stroke]="corCabelo">
        <path d="M56 92 Q46 120 52 156"/>
        <path d="M144 92 Q154 120 148 156"/>
      </g>
    }
  }

  <!-- pescoço e roupa -->
  <rect x="86" y="118" width="28" height="40" [attr.fill]="pele"/>
  <path d="M28 200 C28 162 60 148 100 148 C140 148 172 162 172 200 Z" [attr.fill]="corRoupa"/>
  @switch (c.roupa) {
    @case ('camiseta') {
      <ellipse cx="100" cy="149" rx="19" ry="9" [attr.fill]="pele"/>
    }
    @case ('decote') {
      <polygon points="80,149 120,149 100,178" [attr.fill]="pele"/>
    }
    @case ('social') {
      <polygon points="88,148 112,148 100,166" [attr.fill]="pele"/>
      <polygon points="84,146 100,168 78,162" fill="#FFFFFF" stroke="#D1D5DB" stroke-width="1"/>
      <polygon points="116,146 100,168 122,162" fill="#FFFFFF" stroke="#D1D5DB" stroke-width="1"/>
      <circle cx="100" cy="182" r="2.4" fill="#FFFFFF"/>
      <circle cx="100" cy="194" r="2.4" fill="#FFFFFF"/>
    }
    @case ('moletom') {
      <ellipse cx="100" cy="150" rx="17" ry="8" [attr.fill]="pele"/>
      <path d="M70 152 Q100 182 130 152" fill="none" stroke="rgba(0,0,0,0.25)" stroke-width="7" stroke-linecap="round"/>
      <line x1="92" y1="170" x2="90" y2="190" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="108" y1="170" x2="110" y2="190" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round"/>
    }
  }
  <ellipse cx="100" cy="136" rx="20" ry="6" fill="rgba(0,0,0,0.12)"/>

  <!-- orelhas, cabeça e rosto -->
  <circle cx="58" cy="94" r="8" [attr.fill]="pele"/>
  <circle cx="142" cy="94" r="8" [attr.fill]="pele"/>
  @if (c.acessorio === 'brincos') {
    <circle cx="58" cy="106" r="3.5" fill="#F5B301"/>
    <circle cx="142" cy="106" r="3.5" fill="#F5B301"/>
  }
  <ellipse cx="100" cy="90" rx="43" ry="48" [attr.fill]="pele"/>
  <ellipse cx="74" cy="108" rx="7" ry="4" fill="#F28B82" opacity="0.25"/>
  <ellipse cx="126" cy="108" rx="7" ry="4" fill="#F28B82" opacity="0.25"/>

  <!-- olhos -->
  <ellipse cx="82" cy="92" [attr.rx]="olhoRx" [attr.ry]="olhoRy" fill="#FFFFFF"/>
  <circle cx="82" cy="93" r="4.6" [attr.fill]="corOlhos"/>
  <circle cx="82" cy="93" r="2.2" fill="#111111"/>
  <circle cx="83.6" cy="91.2" r="1.2" fill="#FFFFFF"/>
  @if (c.expressao === 'piscadinha') {
    <path d="M110 93 Q118 86 126 93" fill="none" stroke="#2B1B14" stroke-width="3" stroke-linecap="round"/>
  } @else {
    <ellipse cx="118" cy="92" [attr.rx]="olhoRx" [attr.ry]="olhoRy" fill="#FFFFFF"/>
    <circle cx="118" cy="93" r="4.6" [attr.fill]="corOlhos"/>
    <circle cx="118" cy="93" r="2.2" fill="#111111"/>
    <circle cx="119.6" cy="91.2" r="1.2" fill="#FFFFFF"/>
  }

  <!-- sobrancelhas, nariz e boca -->
  <g fill="none" stroke-width="3.2" stroke-linecap="round" [attr.stroke]="corSobrancelha">
    <path [attr.d]="sobrancelhaEsq"/>
    <path [attr.d]="sobrancelhaDir"/>
  </g>
  <path d="M98 100 Q100 107 104 104" fill="none" stroke="rgba(0,0,0,0.28)" stroke-width="2.2" stroke-linecap="round"/>
  @switch (c.expressao) {
    @case ('sorrisao') {
      <path d="M83 110 Q100 134 117 110 Z" fill="#7A2E2E"/>
      <path d="M86 110.5 Q100 116 114 110.5 Z" fill="#FFFFFF"/>
    }
    @case ('neutro') {
      <path d="M89 118 L111 118" fill="none" stroke="#7A2E2E" stroke-width="3.2" stroke-linecap="round"/>
    }
    @case ('surpreso') {
      <ellipse cx="100" cy="119" rx="6" ry="8" fill="#7A2E2E"/>
    }
    @default {
      <path d="M85 112 Q100 126 115 112" fill="none" stroke="#7A2E2E" stroke-width="3.2" stroke-linecap="round"/>
    }
  }

  <!-- cabelo, parte da frente -->
  @switch (c.cabelo) {
    @case ('curto') {
      <path d="M55 84 C50 48 78 32 100 32 C124 32 150 48 145 84 C138 68 122 58 100 58 C78 58 62 68 55 84 Z" [attr.fill]="corCabelo"/>
    }
    @case ('coque') {
      <path d="M55 84 C50 48 78 32 100 32 C124 32 150 48 145 84 C138 68 122 58 100 58 C78 58 62 68 55 84 Z" [attr.fill]="corCabelo"/>
    }
    @case ('trancas') {
      <path d="M55 84 C50 48 78 32 100 32 C124 32 150 48 145 84 C138 68 122 58 100 58 C78 58 62 68 55 84 Z" [attr.fill]="corCabelo"/>
    }
    @case ('franja') {
      <path d="M54 92 C46 44 78 30 100 30 C126 30 154 44 146 92 C142 80 140 74 138 70 L62 70 C60 74 58 80 54 92 Z" [attr.fill]="corCabelo"/>
    }
    @case ('longo') {
      <path d="M53 90 C46 44 78 30 102 32 C130 34 152 48 147 90 C142 70 128 60 108 56 C90 66 66 68 53 90 Z" [attr.fill]="corCabelo"/>
    }
    @case ('cacheado') {
      <g [attr.fill]="corCabelo">
        <circle cx="70" cy="62" r="13"/>
        <circle cx="86" cy="54" r="13"/>
        <circle cx="104" cy="52" r="13"/>
        <circle cx="122" cy="56" r="13"/>
        <circle cx="136" cy="66" r="11"/>
        <circle cx="58" cy="76" r="9"/>
        <circle cx="142" cy="78" r="8"/>
      </g>
    }
    @case ('crespo') {
      <path d="M56 82 C58 60 78 52 100 52 C122 52 142 60 144 82 C134 68 120 62 100 62 C80 62 66 68 56 82 Z" [attr.fill]="corCabelo"/>
    }
  }

  <!-- óculos -->
  @if (c.acessorio === 'oculos') {
    <g fill="none" stroke="#1F2937" stroke-width="3" stroke-linecap="round">
      <circle cx="82" cy="92" r="14"/>
      <circle cx="118" cy="92" r="14"/>
      <path d="M96 92 L104 92"/>
      <path d="M68 90 L58 88"/>
      <path d="M132 90 L142 88"/>
    </g>
  }
</svg>
  `,
})
export class AvatarViewComponent {

  c: AvatarConfig = { ...AVATAR_PADRAO };

  @Input() set config(valor: Partial<AvatarConfig> | null | undefined) {
    this.c = sanitizarAvatar(valor);
  }

  get pele(): string { return corDe(PELES, this.c.pele); }
  get corCabelo(): string { return corDe(CORES_CABELO, this.c.corCabelo); }
  get corOlhos(): string { return corDe(OLHOS, this.c.olhos); }
  get corRoupa(): string { return corDe(CORES_ROUPA, this.c.corRoupa); }
  get corSobrancelha(): string { return this.c.cabelo === 'careca' ? '#3A2A20' : this.corCabelo; }

  get olhoRx(): number { return this.c.expressao === 'surpreso' ? 9 : 7.5; }
  get olhoRy(): number { return this.c.expressao === 'surpreso' ? 10 : 8; }

  private get alturaSobrancelha(): number { return this.c.expressao === 'surpreso' ? 70 : 76; }

  get sobrancelhaEsq(): string {
    const y = this.alturaSobrancelha;
    return this.c.expressao === 'neutro'
      ? `M71 ${y} L93 ${y}`
      : `M71 ${y + 1} Q82 ${y - 5} 93 ${y + 1}`;
  }

  get sobrancelhaDir(): string {
    const y = this.alturaSobrancelha;
    return this.c.expressao === 'neutro'
      ? `M107 ${y} L129 ${y}`
      : `M107 ${y + 1} Q118 ${y - 5} 129 ${y + 1}`;
  }
}
