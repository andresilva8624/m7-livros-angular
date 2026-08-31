export type StatusLivro = 'aberto' | 'em_andamento' | 'concluido';

export interface Livro {
  id: number;
  titulo: string;
  autor: string;
  categoria: string;
  ano: number;
  status: StatusLivro;
  descricao?: string;
}
