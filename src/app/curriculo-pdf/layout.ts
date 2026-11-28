import { Base, Ficha, Selecao } from './modelo';

// A prévia e o PDF são desenhados a partir da mesma lista de elementos
export type Elemento =
  | { t: 'texto'; x: number; y: number; texto: string; tam: number; negrito: boolean; cor: string; largura: number }
  | { t: 'ret'; x: number; y: number; w: number; h: number; cor: string }
  | { t: 'foto'; x: number; y: number; w: number; h: number; src: string };

export const LARGURA = 595;
export const ALTURA = 842;
const MARGEM = 44;

// Larguras oficiais da fonte Helvetica (caracteres 32 a 126)
const NORMAL = ('278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 '
  + '1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 '
  + '333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584').split(' ').map(Number);
const NEGRITO = ('278 333 474 556 556 889 722 238 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 333 333 584 584 584 611 '
  + '975 722 722 722 722 667 611 778 722 278 556 722 611 833 722 778 667 778 722 667 611 722 667 944 667 667 611 333 278 333 584 556 '
  + '333 556 611 556 611 556 333 611 611 278 278 556 278 889 611 611 611 611 389 556 333 611 556 778 556 556 500 389 280 389 584').split(' ').map(Number);

export function medir(texto: string, tam: number, negrito: boolean): number {
  const tabela = negrito ? NEGRITO : NORMAL;
  let total = 0;
  for (const letra of texto.normalize('NFD').replace(/[̀-ͯ]/g, '')) {
    total += tabela[letra.charCodeAt(0) - 32] ?? 556;
  }
  return total * tam / 1000;
}

function quebrar(texto: string, tam: number, negrito: boolean, max: number): string[] {
  const linhas: string[] = [];
  for (const paragrafo of texto.replace(/\r/g, '').split('\n')) {
    let atual = '';
    for (let palavra of paragrafo.split(/\s+/).filter(Boolean)) {
      // Palavra maior que a linha (links) é dividida
      while (medir(palavra, tam, negrito) > max) {
        let corte = palavra.length - 1;
        while (corte > 1 && medir(palavra.slice(0, corte), tam, negrito) > max) {
          corte--;
        }
        if (atual) { linhas.push(atual); atual = ''; }
        linhas.push(palavra.slice(0, corte));
        palavra = palavra.slice(corte);
      }
      const teste = atual ? `${atual} ${palavra}` : palavra;
      if (medir(teste, tam, negrito) > max) {
        linhas.push(atual);
        atual = palavra;
      } else {
        atual = teste;
      }
    }
    if (atual) { linhas.push(atual); }
  }
  return linhas;
}

function mes(valor?: string): string {
  const partes = /^(\d{4})-(\d{2})/.exec(valor ?? '');
  return partes ? `${partes[2]}/${partes[1]}` : valor ?? '';
}

function dia(valor?: string): string {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor ?? '');
  return partes ? `${partes[3]}/${partes[2]}/${partes[1]}` : valor ?? '';
}

export function montarPaginas(base: Base, selecao: Selecao): Elemento[][] {
  const paginas: Elemento[][] = [[]];
  let y = MARGEM;

  const p = (k: string): string => selecao.campos.includes(k) ? (base.pessoais[k] ?? '').trim() : '';
  const atual = () => paginas[paginas.length - 1];

  const reservar = (altura: number) => {
    if (y + altura > ALTURA - MARGEM) {
      paginas.push([]);
      y = MARGEM;
    }
  };

  const escrever = (texto: string, tam = 10, negrito = false, cor = '#222222', x = MARGEM, max = LARGURA - MARGEM - x) => {
    for (const linha of quebrar(texto, tam, negrito, max)) {
      reservar(tam * 1.45);
      atual().push({ t: 'texto', x, y: y + tam, texto: linha, tam, negrito, cor, largura: medir(linha, tam, negrito) });
      y += tam * 1.45;
    }
  };

  const secao = (titulo: string) => {
    reservar(58);
    y += 12;
    escrever(titulo.toUpperCase(), 11.5, true, selecao.cor);
    atual().push({ t: 'ret', x: MARGEM, y: y + 1, w: LARGURA - 2 * MARGEM, h: 1.2, cor: selecao.cor });
    y += 9;
  };

  // Cabeçalho
  atual().push({ t: 'ret', x: 0, y: 0, w: LARGURA, h: 10, cor: selecao.cor });
  const comFoto = selecao.foto && !!base.foto;
  const largura = LARGURA - 2 * MARGEM - (comFoto ? 102 : 0);
  if (comFoto) {
    atual().push({ t: 'foto', x: LARGURA - MARGEM - 84, y: MARGEM - 8, w: 84, h: 112, src: base.foto });
  }
  escrever(base.pessoais['nomeSocial'] && selecao.campos.includes('nomeSocial') ? p('nomeSocial') : p('nome') || 'Seu nome', 22, true, selecao.cor, MARGEM, largura);
  y += 3;

  const juntar = (partes: string[]) => partes.filter(Boolean).join('  •  ');
  const rotulo = (texto: string, valor: string) => valor ? `${texto}: ${valor}` : '';
  const rua = [p('logradouro'), p('numero'), p('complemento'), p('bairro')].filter(Boolean).join(', ');
  const cidade = [p('cidade'), p('uf')].filter(Boolean).join(' - ');

  for (const linha of [
    juntar([p('telefone'), rotulo('Recado', p('telefone2')), p('email')]),
    juntar([rua, cidade, rotulo('CEP', p('cep'))]),
    juntar([p('linkedin'), p('portfolio')]),
    juntar([rotulo('Nascimento', dia(p('nascimento'))), p('nacionalidade'), rotulo('Natural de', p('naturalidade')), p('estadoCivil'), p('genero')]),
    juntar([rotulo('Mãe', p('nomeMae')), rotulo('Pai', p('nomePai'))]),
    juntar([rotulo('Disponibilidade', p('disponibilidade')), rotulo('CNH', p('cnh'))])
  ]) {
    if (linha) { escrever(linha, 9.5, false, '#444444', MARGEM, largura); }
  }
  if (comFoto) { y = Math.max(y, MARGEM + 112); }

  if (p('objetivo')) { secao('Objetivo'); escrever(p('objetivo')); }
  if (p('resumo')) { secao('Resumo'); escrever(p('resumo')); }

  const lista = (titulo: string, itens: Ficha[], ids: string[], cab: (f: Ficha) => string[]) => {
    const escolhidos = itens.filter(item => ids.includes(item['id']));
    if (!escolhidos.length) { return; }
    secao(titulo);
    for (const item of escolhidos) {
      const [principal, detalhe] = cab(item);
      reservar(40);
      escrever(principal, 10.5, true);
      if (detalhe) { escrever(detalhe, 9.5, false, '#555555'); }
      if (item['descricao']) { escrever(item['descricao'], 9.5); }
      y += 6;
    }
  };
  const periodo = (f: Ficha, aberto: string) =>
    f['inicio'] ? `${mes(f['inicio'])} a ${mes(f['fim']) || aberto}` : mes(f['fim']);

  lista('Formação', base.escolaridade, selecao.escolaridade, f => [
    f['curso'] || f['nivel'] || 'Formação',
    juntar([f['instituicao'], f['curso'] ? f['nivel'] : '', f['situacao'], f['periodo'], periodo(f, 'atual')])
  ]);
  lista('Experiência', base.experiencias, selecao.experiencias, f => [
    [f['cargo'], f['empresa']].filter(Boolean).join(' - ') || 'Experiência',
    juntar([f['tipo'], f['cidade'], periodo(f, 'atual')])
  ]);
  lista('Cursos e certificações', base.cursos, selecao.cursos, f => [
    f['nome'] || 'Curso',
    juntar([f['instituicao'], f['horas'] ? `Carga horária: ${f['horas']}` : '', mes(f['fim']), f['codigo']])
  ]);

  if (p('habilidades')) { secao('Habilidades'); escrever(p('habilidades')); }
  if (p('idiomas')) { secao('Idiomas'); escrever(p('idiomas')); }
  if (p('adicionais')) { secao('Informações adicionais'); escrever(p('adicionais')); }

  return paginas;
}

const escapar = (texto: string) => texto.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

export function paginaEmSvg(elementos: Elemento[]): string {
  const corpo = elementos.map(e => {
    if (e.t === 'ret') {
      return `<rect x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" fill="${escapar(e.cor)}"/>`;
    }
    if (e.t === 'foto') {
      return `<image x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" preserveAspectRatio="none" href="${escapar(e.src)}"/>`;
    }
    return `<text x="${e.x}" y="${e.y}" font-family="Helvetica, Arial, sans-serif" font-size="${e.tam}" `
      + `font-weight="${e.negrito ? 700 : 400}" fill="${escapar(e.cor)}" textLength="${e.largura.toFixed(2)}" `
      + `lengthAdjust="spacingAndGlyphs">${escapar(e.texto)}</text>`;
  }).join('');

  return `<svg viewBox="0 0 ${LARGURA} ${ALTURA}" width="100%" style="display:block;background:#fff">${corpo}</svg>`;
}
