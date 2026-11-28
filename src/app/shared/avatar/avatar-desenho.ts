import {
  AvatarConfig, CORES_CABELO, CORES_ROUPA, OLHOS, PELES, corDe, sanitizarAvatar
} from './avatar-config';

// Clareia (fator > 0) ou escurece (fator < 0) uma cor "#rrggbb"
function tom(cor: string, fator: number): string {
  const alvo = fator > 0 ? 255 : 0;
  return '#' + [1, 3, 5]
    .map(i => parseInt(cor.slice(i, i + 2), 16))
    .map(v => Math.round(v + (alvo - v) * Math.abs(fator)).toString(16).padStart(2, '0'))
    .join('');
}

const forma = (d: string, cor: string, extra = '') => `<path d="${d}" fill="${cor}" ${extra}/>`;

const traco = (d: string, cor: string, largura: number, extra = '') =>
  `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${largura}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;

const bolas = (lista: number[][], cor: string) =>
  lista.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${cor}"/>`).join('');

// Franja lisa repartida de lado, usada em vários penteados
const TOPO = 'M54 92C48 52 70 31 101 31C133 31 153 52 146 93C142 80 137 70 128 63C112 72 84 74 66 66C60 73 56 82 54 92Z';

function cabeloAtras(estilo: string, cor: string): string {
  const sombra = tom(cor, -0.22);

  switch (estilo) {
    case 'longo':
      return forma('M100 28C58 28 45 60 46 96C47 130 36 148 42 168C56 180 76 174 80 160L122 160C126 174 146 180 158 168C164 148 153 130 154 96C155 60 142 28 100 28Z', sombra);
    case 'cacheado':
      return bolas([[100, 52, 34], [68, 62, 24], [132, 62, 24], [52, 88, 20], [148, 88, 20],
        [50, 116, 17], [150, 116, 17], [60, 140, 14], [140, 140, 14]], sombra);
    case 'crespo': {
      const volta = Array.from({ length: 22 }, (_, i) => {
        const angulo = (i / 22) * Math.PI * 2;
        return [+(100 + Math.cos(angulo) * 55).toFixed(1), +(72 + Math.sin(angulo) * 50).toFixed(1), 12];
      });
      return bolas([...volta, [100, 72, 54]], cor);
    }
    case 'coque':
      return bolas([[100, 28, 21]], cor) + traco('M87 24Q100 14 113 24', tom(cor, 0.22), 3);
    case 'trancas':
      return [-1, 1].map(lado => bolas(
        [0, 1, 2, 3, 4, 5].map(i => [100 + lado * (47 + (i % 2) * 3), 92 + i * 14, 11 - i * 0.7]), cor
      ) + bolas([[100 + lado * 50, 177, 4]], '#f5b301')).join('');
    default:
      return '';
  }
}

function cabeloFrente(estilo: string, cor: string): string {
  const brilho = tom(cor, 0.24);
  const luz = traco('M74 49Q90 38 112 41', brilho, 4, 'opacity="0.75"');

  switch (estilo) {
    case 'curto':
      return forma('M55 86C48 54 68 33 96 33C106 24 126 28 130 37C147 45 151 64 145 87C141 72 136 64 127 59C110 68 82 66 68 60C61 67 57 75 55 86Z', cor) + luz;
    case 'franja':
      return forma('M53 98C46 52 70 30 100 30C132 30 154 52 147 98C143 86 141 78 138 74Q128 78 118 67Q106 79 94 68Q82 79 70 68L63 75C59 81 55 89 53 98Z', cor) + luz;
    case 'longo':
      return forma(TOPO, cor) + luz;
    case 'coque':
    case 'trancas':
      return forma('M56 84C54 50 76 36 100 36C124 36 146 50 144 84C134 62 118 56 100 56C82 56 66 62 56 84Z', cor) + luz;
    case 'cacheado':
      return bolas([[66, 64, 13], [76, 50, 14], [92, 42, 15], [110, 41, 15], [126, 49, 14], [136, 63, 12], [57, 78, 9], [143, 78, 9]], cor)
        + traco('M82 46q6 -7 13 -2M112 44q8 -4 12 4', brilho, 2.5);
    case 'crespo':
      return bolas([[64, 64, 10], [73, 54, 12], [87, 48, 12], [102, 46, 12], [117, 48, 12], [129, 55, 11], [137, 65, 9]], cor);
    default:
      return traco('M80 52Q94 43 108 45', '#ffffff', 4, 'opacity="0.25"');
  }
}

function roupa(tipo: string, cor: string, pele: string): string {
  const escura = tom(cor, -0.25);
  const base = forma('M26 204C28 166 56 151 80 147Q100 160 120 147C144 151 172 166 174 204Z', cor)
    + traco('M52 204Q52 184 58 172M148 204Q148 184 142 172', escura, 3, 'opacity="0.6"');

  switch (tipo) {
    case 'decote':
      return base + forma('M80 147Q100 160 120 147L100 180Z', pele) + traco('M80 147L100 180L120 147', escura, 4);
    case 'social':
      return base + forma('M82 147L100 172L118 147Q100 158 82 147Z', pele)
        + forma('M80 146L100 170L84 175L70 153Z', '#ffffff') + forma('M120 146L100 170L116 175L130 153Z', '#ffffff')
        + bolas([[100, 183, 2.6], [100, 196, 2.6]], '#ffffff');
    case 'moletom':
      return base + traco('M72 150Q74 176 100 176Q126 176 128 150', escura, 11)
        + traco('M91 175L89 195M109 175L111 195', '#ffffff', 3) + bolas([[89, 196, 3], [111, 196, 3]], '#ffffff');
    default:
      return base + traco('M80 148Q100 164 120 148', escura, 5);
  }
}

function olho(x: number, iris: string, grande: boolean): string {
  const r = grande ? 8.6 : 7.2;
  return `<ellipse cx="${x}" cy="95" rx="${r}" ry="${r + 1}" fill="#ffffff"/>`
    + bolas([[x, 96, 5.6]], iris) + bolas([[x, 96, 2.8]], '#16100e')
    + bolas([[x + 2.2, 93.4, 1.9], [x - 2, 98.4, 0.9]], '#ffffff')
    + traco(`M${x - r - 1} 91Q${x} ${grande ? 79 : 83} ${x + r + 1} 91`, '#2a1a14', 2.6);
}

function boca(expressao: string): string {
  const cor = '#8c3340';
  switch (expressao) {
    case 'sorrisao':
      return forma('M84 115Q100 119 116 115Q113 133 100 133Q87 133 84 115Z', cor)
        + forma('M87 117Q100 120 113 117L111 121Q100 124 89 121Z', '#ffffff')
        + forma('M92 129Q100 123 108 129Q100 134 92 129Z', '#e8737f');
    case 'neutro':
      return traco('M91 120Q100 123 109 120', cor, 3.4);
    case 'surpreso':
      return `<ellipse cx="100" cy="122" rx="6" ry="7.5" fill="${cor}"/>`;
    default:
      return traco('M87 117Q100 130 113 117', cor, 3.6);
  }
}

// Monta o SVG. Só entram valores das listas fixas, nunca texto digitado.
export function desenharAvatar(bruto: Partial<AvatarConfig> | null | undefined): string {
  const c = sanitizarAvatar(bruto);
  const pele = corDe(PELES, c.pele);
  const peleEscura = tom(pele, -0.18);
  const cabelo = corDe(CORES_CABELO, c.corCabelo);
  const corRoupa = corDe(CORES_ROUPA, c.corRoupa);
  const iris = corDe(OLHOS, c.olhos);
  const sobrancelha = c.cabelo === 'careca' ? '#3a2a20' : tom(cabelo, -0.25);
  const surpreso = c.expressao === 'surpreso';
  const y = surpreso ? 74 : 78;

  return '<svg viewBox="0 0 200 200" width="100%" height="100%" role="img" aria-label="Avatar" style="display:block">'
    // fundo na cor da roupa, bem clarinho
    + `<rect width="200" height="200" fill="${tom(corRoupa, 0.78)}"/>`
    + bolas([[100, 96, 82]], tom(corRoupa, 0.88))
    + cabeloAtras(c.cabelo, cabelo)
    + forma('M85 118L85 150Q100 164 115 150L115 118Z', pele)
    + forma('M85 128Q100 148 115 128L115 138Q100 156 85 138Z', peleEscura)
    + roupa(c.roupa, corRoupa, pele)
    + bolas([[56, 98, 10], [144, 98, 10]], pele) + bolas([[56, 98, 4.5], [144, 98, 4.5]], peleEscura)
    + (c.acessorio === 'brincos'
      ? bolas([[55, 112, 4.5], [145, 112, 4.5]], '#f5b301') + bolas([[54, 110.5, 1.4], [144, 110.5, 1.4]], '#fff3c4')
      : '')
    + forma('M100 44C130 44 145 64 145 92C145 123 124 144 100 144C76 144 55 123 55 92C55 64 70 44 100 44Z', pele)
    + [74, 126].map(x => `<ellipse cx="${x}" cy="111" rx="8.5" ry="5" fill="#ff6f7d" opacity="0.28"/>`).join('')
    + olho(81, iris, surpreso)
    + (c.expressao === 'piscadinha' ? traco('M110 96Q119 87 128 96', '#2a1a14', 3.4) : olho(119, iris, surpreso))
    + traco(c.expressao === 'neutro'
      ? `M71 ${y}Q81 ${y - 2} 91 ${y}M109 ${y}Q119 ${y - 2} 129 ${y}`
      : `M71 ${y + 1}Q80 ${y - 6} 91 ${y - 1}M109 ${y - 1}Q120 ${y - 6} 129 ${y + 1}`, sobrancelha, 4)
    + traco('M97 108Q100 112 104 108', tom(pele, -0.3), 2.6)
    + boca(c.expressao)
    + cabeloFrente(c.cabelo, cabelo)
    + (c.acessorio === 'oculos'
      ? [66, 104].map(x => `<rect x="${x}" y="83" width="30" height="25" rx="11" fill="#ffffff" fill-opacity="0.14" stroke="#26264a" stroke-width="3"/>`).join('')
        + traco('M96 92Q100 88 104 92M66 91L56 89M134 91L144 89', '#26264a', 3)
      : '')
    + '</svg>';
}
