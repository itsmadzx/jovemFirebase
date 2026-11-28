// Tudo que o avatar pode ter. No Firestore guardamos só os ids (ex.: "p3", "cacheado"),
// nunca imagens: o desenho é feito em SVG pelo AvatarViewComponent.

export interface AvatarConfig {
  pele: string;
  cabelo: string;
  corCabelo: string;
  olhos: string;
  expressao: string;
  roupa: string;
  corRoupa: string;
  acessorio: string;
}

export interface Opcao {
  id: string;
  nome: string;
  cor?: string;
}

export interface AvatarPronto {
  nome: string;
  config: AvatarConfig;
}

export const PELES: Opcao[] = [
  { id: 'p1', nome: 'Tom 1', cor: '#FBE3D2' },
  { id: 'p2', nome: 'Tom 2', cor: '#F3CBA8' },
  { id: 'p3', nome: 'Tom 3', cor: '#E2AC82' },
  { id: 'p4', nome: 'Tom 4', cor: '#C68642' },
  { id: 'p5', nome: 'Tom 5', cor: '#A5693A' },
  { id: 'p6', nome: 'Tom 6', cor: '#8A5A36' },
  { id: 'p7', nome: 'Tom 7', cor: '#654026' },
  { id: 'p8', nome: 'Tom 8', cor: '#43291A' },
];

export const CABELOS: Opcao[] = [
  { id: 'curto', nome: 'Curto' },
  { id: 'franja', nome: 'Com franja' },
  { id: 'longo', nome: 'Longo' },
  { id: 'cacheado', nome: 'Cacheado' },
  { id: 'crespo', nome: 'Crespo' },
  { id: 'coque', nome: 'Coque' },
  { id: 'trancas', nome: 'Tranças' },
  { id: 'careca', nome: 'Sem cabelo' },
];

export const CORES_CABELO: Opcao[] = [
  { id: 'preto', nome: 'Preto', cor: '#1E1B1B' },
  { id: 'marrom-escuro', nome: 'Castanho escuro', cor: '#3B2417' },
  { id: 'marrom', nome: 'Castanho', cor: '#6B4226' },
  { id: 'loiro', nome: 'Loiro', cor: '#D9B15B' },
  { id: 'ruivo', nome: 'Ruivo', cor: '#B5532B' },
  { id: 'grisalho', nome: 'Grisalho', cor: '#A8A8B3' },
  { id: 'roxo', nome: 'Roxo', cor: '#7C5CFA' },
  { id: 'rosa', nome: 'Rosa', cor: '#EC6FA8' },
  { id: 'azul', nome: 'Azul', cor: '#3B82F6' },
];

export const OLHOS: Opcao[] = [
  { id: 'castanho', nome: 'Castanhos', cor: '#5B3A29' },
  { id: 'preto', nome: 'Pretos', cor: '#1F1A17' },
  { id: 'mel', nome: 'Mel', cor: '#B07A2A' },
  { id: 'verde', nome: 'Verdes', cor: '#4F7F52' },
  { id: 'azul', nome: 'Azuis', cor: '#4A78B8' },
];

export const EXPRESSOES: Opcao[] = [
  { id: 'feliz', nome: 'Feliz' },
  { id: 'sorrisao', nome: 'Sorrisão' },
  { id: 'neutro', nome: 'Tranquilo' },
  { id: 'surpreso', nome: 'Surpreso' },
  { id: 'piscadinha', nome: 'Piscadinha' },
];

export const ROUPAS: Opcao[] = [
  { id: 'camiseta', nome: 'Camiseta' },
  { id: 'decote', nome: 'Decote em V' },
  { id: 'social', nome: 'Social' },
  { id: 'moletom', nome: 'Moletom' },
];

export const CORES_ROUPA: Opcao[] = [
  { id: 'indigo', nome: 'Índigo', cor: '#4434E9' },
  { id: 'marinho', nome: 'Azul marinho', cor: '#151DA3' },
  { id: 'verde', nome: 'Verde', cor: '#10B981' },
  { id: 'amarelo', nome: 'Amarelo', cor: '#F59E0B' },
  { id: 'vermelho', nome: 'Vermelho', cor: '#EF4444' },
  { id: 'rosa', nome: 'Rosa', cor: '#EC4899' },
  { id: 'preto', nome: 'Preto', cor: '#111827' },
  { id: 'cinza', nome: 'Cinza', cor: '#E5E7EB' },
];

export const ACESSORIOS: Opcao[] = [
  { id: 'nenhum', nome: 'Nenhum' },
  { id: 'oculos', nome: 'Óculos' },
  { id: 'brincos', nome: 'Brincos' },
];

export const AVATAR_PADRAO: AvatarConfig = {
  pele: 'p3',
  cabelo: 'curto',
  corCabelo: 'marrom-escuro',
  olhos: 'castanho',
  expressao: 'feliz',
  roupa: 'camiseta',
  corRoupa: 'indigo',
  acessorio: 'nenhum',
};

const pronto = (nome: string, mudancas: Partial<AvatarConfig>): AvatarPronto => ({
  nome,
  config: { ...AVATAR_PADRAO, ...mudancas },
});

// Avatares prontos, com tons de pele, cabelos e jeitos variados
export const AVATARES_PRONTOS: AvatarPronto[] = [
  pronto('Bia', { pele: 'p2', cabelo: 'longo', corCabelo: 'loiro', olhos: 'azul', expressao: 'sorrisao', corRoupa: 'rosa' }),
  pronto('Davi', { pele: 'p7', cabelo: 'crespo', corCabelo: 'preto', olhos: 'preto', roupa: 'moletom', corRoupa: 'marinho' }),
  pronto('Luana', { pele: 'p6', cabelo: 'cacheado', olhos: 'castanho', expressao: 'sorrisao', roupa: 'decote', corRoupa: 'amarelo', acessorio: 'brincos' }),
  pronto('Caio', { pele: 'p4', cabelo: 'curto', corCabelo: 'preto', expressao: 'neutro', roupa: 'social', corRoupa: 'cinza', acessorio: 'oculos' }),
  pronto('Yuri', { pele: 'p2', cabelo: 'franja', corCabelo: 'preto', olhos: 'preto', corRoupa: 'verde' }),
  pronto('Tainá', { pele: 'p4', cabelo: 'longo', corCabelo: 'preto', olhos: 'preto', corRoupa: 'vermelho' }),
  pronto('Léo', { pele: 'p5', cabelo: 'coque', corCabelo: 'marrom', expressao: 'neutro', roupa: 'moletom', corRoupa: 'verde' }),
  pronto('Jade', { pele: 'p8', cabelo: 'trancas', corCabelo: 'preto', olhos: 'preto', expressao: 'piscadinha', roupa: 'moletom', corRoupa: 'indigo' }),
  pronto('Rafa', { pele: 'p3', cabelo: 'careca', olhos: 'verde', expressao: 'surpreso', roupa: 'social', corRoupa: 'marinho' }),
  pronto('Nina', { pele: 'p1', cabelo: 'coque', corCabelo: 'ruivo', olhos: 'verde', expressao: 'piscadinha', corRoupa: 'amarelo' }),
  pronto('Theo', { pele: 'p5', cabelo: 'cacheado', corCabelo: 'marrom', olhos: 'mel', expressao: 'sorrisao', corRoupa: 'verde', acessorio: 'oculos' }),
  pronto('Lia', { pele: 'p6', cabelo: 'crespo', corCabelo: 'grisalho', olhos: 'castanho', roupa: 'decote', corRoupa: 'rosa', acessorio: 'oculos' }),
];

export function corDe(lista: Opcao[], id: string): string {
  return (lista.find(o => o.id === id) ?? lista[0]).cor ?? '#000000';
}

function idValido(lista: Opcao[], id: unknown, padrao: string): string {
  return typeof id === 'string' && lista.some(o => o.id === id) ? id : padrao;
}

// Garante que dados vindos do Firestore (ou de versões antigas) sempre formam um avatar válido
export function sanitizarAvatar(bruto: any): AvatarConfig {
  const p = AVATAR_PADRAO;
  return {
    pele: idValido(PELES, bruto?.pele, p.pele),
    cabelo: idValido(CABELOS, bruto?.cabelo, p.cabelo),
    corCabelo: idValido(CORES_CABELO, bruto?.corCabelo, p.corCabelo),
    olhos: idValido(OLHOS, bruto?.olhos, p.olhos),
    expressao: idValido(EXPRESSOES, bruto?.expressao, p.expressao),
    roupa: idValido(ROUPAS, bruto?.roupa, p.roupa),
    corRoupa: idValido(CORES_ROUPA, bruto?.corRoupa, p.corRoupa),
    acessorio: idValido(ACESSORIOS, bruto?.acessorio, p.acessorio),
  };
}

export function mesmoAvatar(a: AvatarConfig, b: AvatarConfig): boolean {
  return (Object.keys(a) as (keyof AvatarConfig)[]).every(chave => a[chave] === b[chave]);
}
