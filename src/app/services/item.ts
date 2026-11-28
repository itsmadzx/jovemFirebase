export type TipoItem = 'curso' | 'vaga';

// Formato único para cursos e vagas: usado nos cards, no pop-up e nos favoritos
export interface ItemCatalogo {
  id: string;
  tipo: TipoItem;
  titulo: string;
  organizacao: string;
  descricao: string;
  link: string;
  etiquetas: string[];
  area?: string;          // cursos
  horas?: number;         // cursos
  categoria?: string;     // vagas: estagio, aprendiz, efetivo, outros
  modalidade?: string;    // vagas: remoto, hibrido, presencial
  cidade?: string;
  estado?: string;
  publicadaEm?: string;
  prazo?: string;
}
