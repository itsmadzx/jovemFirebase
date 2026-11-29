import { ALTURA, Elemento, LARGURA } from './layout';

// Gera o arquivo PDF sem bibliotecas externas.
// Cada caractere da "string binária" vale um byte.
const ESPECIAIS: Record<string, number> = {
  '€': 128, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151, '…': 133
};

function textoPdf(texto: string): string {
  return Array.from(texto, letra => {
    const codigo = ESPECIAIS[letra] ?? letra.charCodeAt(0);
    const valido = codigo >= 32 && codigo <= 255 ? String.fromCharCode(codigo) : '?';
    return '()\\'.includes(valido) ? `\\${valido}` : valido;
  }).join('');
}

function cor(valor: string): string {
  return [1, 3, 5].map(i => (parseInt(valor.slice(i, i + 2), 16) / 255).toFixed(3)).join(' ');
}

// Lê largura e altura de um JPEG
function medidasJpeg(dados: string): { w: number; h: number } {
  let i = 2;
  while (i < dados.length) {
    const marca = dados.charCodeAt(i + 1);
    const tamanho = dados.charCodeAt(i + 2) * 256 + dados.charCodeAt(i + 3);
    if (marca >= 192 && marca <= 194) {
      return {
        h: dados.charCodeAt(i + 5) * 256 + dados.charCodeAt(i + 6),
        w: dados.charCodeAt(i + 7) * 256 + dados.charCodeAt(i + 8)
      };
    }
    i += 2 + tamanho;
  }
  throw new Error('foto-invalida');
}

export function gerarPdf(paginas: Elemento[][]): Uint8Array<ArrayBuffer> {
  const objetos: string[] = ['', '', '', ''];
  const novo = (corpo: string) => objetos.push(corpo);          // devolve o número do objeto
  const fluxo = (dicionario: string, dados: string) =>
    `<< ${dicionario} /Length ${dados.length} >>\nstream\n${dados}\nendstream`;

  objetos[0] = '<< /Type /Catalog /Pages 2 0 R >>';
  objetos[2] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  objetos[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';

  const numeros = paginas.map(elementos => {
    const imagens: string[] = [];
    const comandos = elementos.map(e => {
      if (e.t === 'ret') {
        return `${cor(e.cor)} rg ${e.x} ${(ALTURA - e.y - e.h).toFixed(2)} ${e.w} ${e.h} re f`;
      }
      if (e.t === 'foto') {
        const dados = atob(e.src.split(',')[1] ?? '');
        const { w, h } = medidasJpeg(dados);
        const numero = novo(fluxo(
          `/Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`,
          dados));
        const nome = `Im${numero}`;
        imagens.push(`/${nome} ${numero} 0 R`);
        return `q ${e.w} 0 0 ${e.h} ${e.x} ${ALTURA - e.y - e.h} cm /${nome} Do Q`;
      }
      return `BT /F${e.negrito ? 2 : 1} ${e.tam} Tf ${cor(e.cor)} rg ${e.x} ${(ALTURA - e.y).toFixed(2)} Td (${textoPdf(e.texto)}) Tj ET`;
    }).join('\n');

    const conteudo = novo(fluxo('', comandos));
    return novo(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${LARGURA} ${ALTURA}] /Contents ${conteudo} 0 R `
      + `/Resources << /Font << /F1 3 0 R /F2 4 0 R >> /XObject << ${imagens.join(' ')} >> >> >>`);
  });

  objetos[1] = `<< /Type /Pages /Count ${numeros.length} /Kids [${numeros.map(n => `${n} 0 R`).join(' ')}] >>`;

  let arquivo = '%PDF-1.4\n';
  const posicoes = objetos.map((corpo, i) => {
    const posicao = arquivo.length;
    arquivo += `${i + 1} 0 obj\n${corpo}\nendobj\n`;
    return posicao;
  });
  const indice = arquivo.length;
  arquivo += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`
    + posicoes.map(p => `${String(p).padStart(10, '0')} 00000 n \n`).join('')
    + `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${indice}\n%%EOF`;

  return Uint8Array.from(arquivo, letra => letra.charCodeAt(0));
}
