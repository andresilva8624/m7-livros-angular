import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Livro, StatusLivro } from '../models/livro';

@Injectable({
  providedIn: 'root',
})
export class LivrosService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:3000/api/livros';
  private readonly storageKey = 'livros-angular';

  private readonly livrosExemplo: Livro[] = [
    {
      id: 1,
      titulo: 'Dracula',
      autor: 'Bram Stoker',
      categoria: 'Terror',
      ano: 1897,
      status: 'aberto',
      descricao: 'Uma obra clássica de horror que acompanha a luta contra o vampiro Conde Dracula.',
    },
    {
      id: 2,
      titulo: 'O Senhor dos Anéis',
      autor: 'J. R. R. Tolkien',
      categoria: 'Fantasia',
      ano: 1954,
      status: 'em_andamento',
      descricao: 'Uma épica jornada pela Terra-média, com amizade, coragem e poder em cada página.',
    },
    {
      id: 3,
      titulo: 'O Iluminado',
      autor: 'Stephen King',
      categoria: 'Suspense',
      ano: 1977,
      status: 'concluido',
      descricao:
        'Um thriller intenso sobre isolamento, violência e o terror que habita um hotel abandonado.',
    },
  ];

  private livrosEmMemoria: Livro[] = this.carregarLocal();

  private get storageDisponivel(): boolean {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  }

  private carregarLocal(): Livro[] {
    if (!this.storageDisponivel) {
      return [...this.livrosExemplo];
    }

    const valorSalvo = window.localStorage.getItem(this.storageKey);
    if (!valorSalvo) {
      this.persistirLocal([...this.livrosExemplo]);
      return [...this.livrosExemplo];
    }

    try {
      const livros = JSON.parse(valorSalvo) as Livro[];
      return Array.isArray(livros) && livros.length > 0 ? livros : [...this.livrosExemplo];
    } catch {
      return [...this.livrosExemplo];
    }
  }

  private persistirLocal(livros: Livro[]): void {
    if (!this.storageDisponivel) {
      return;
    }

    window.localStorage.setItem(this.storageKey, JSON.stringify(livros));
  }

  async listar(): Promise<Livro[]> {
    try {
      const livros = await firstValueFrom(this.http.get<Livro[]>(this.apiUrl));
      if (Array.isArray(livros)) {
        this.livrosEmMemoria = livros;
        this.persistirLocal(livros);
        return livros;
      }
    } catch {
      // fallback para armazenamento local
    }

    return this.livrosEmMemoria;
  }

  async adicionar(livro: Livro): Promise<Livro> {
    const livroLocal = { ...livro, id: livro.id ?? Date.now() };

    try {
      const livroSalvo = await firstValueFrom(this.http.post<Livro>(this.apiUrl, livroLocal));
      this.livrosEmMemoria = [
        livroSalvo,
        ...this.livrosEmMemoria.filter((item) => item.id !== livroSalvo.id),
      ];
      this.persistirLocal(this.livrosEmMemoria);
      return livroSalvo;
    } catch {
      this.livrosEmMemoria = [
        livroLocal,
        ...this.livrosEmMemoria.filter((item) => item.id !== livroLocal.id),
      ];
      this.persistirLocal(this.livrosEmMemoria);
      return livroLocal;
    }
  }

  async atualizarStatus(id: number, status: StatusLivro): Promise<Livro | undefined> {
    const livroAtualizado = this.livrosEmMemoria.map((livro) =>
      livro.id === id ? { ...livro, status } : livro,
    );
    this.livrosEmMemoria = livroAtualizado;
    this.persistirLocal(this.livrosEmMemoria);

    try {
      return await firstValueFrom(this.http.patch<Livro>(`${this.apiUrl}/${id}`, { status }));
    } catch {
      return this.livrosEmMemoria.find((livro) => livro.id === id);
    }
  }

  async remover(id: number): Promise<void> {
    this.livrosEmMemoria = this.livrosEmMemoria.filter((livro) => livro.id !== id);
    this.persistirLocal(this.livrosEmMemoria);

    try {
      await firstValueFrom(this.http.delete<void>(`${this.apiUrl}/${id}`));
    } catch {
      // quando a API não estiver disponível, o estado local continuará salvo
    }
  }

  async buscarPorId(id: number): Promise<Livro | undefined> {
    const livroLocal = this.livrosEmMemoria.find((livro) => livro.id === id);
    if (livroLocal) {
      return livroLocal;
    }

    try {
      return await firstValueFrom(this.http.get<Livro>(`${this.apiUrl}/${id}`));
    } catch (erro) {
      if (erro instanceof HttpErrorResponse && erro.status === 404) {
        return undefined;
      }
      throw erro;
    }
  }
}
