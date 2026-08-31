import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Livro, StatusLivro } from '../models/livro';

@Injectable({
  providedIn: 'root',
})
export class LivrosService {
  private readonly http = inject(HttpClient);

  // Usa o environment para alternar entre Local e Render automaticamente
  private readonly baseUrl = environment.apiUrl
    ? environment.apiUrl.replace(/\/api\/livros$/, '').replace(/\/$/, '')
    : 'http://localhost:3000';
  private readonly apiUrl = environment.apiUrl?.includes('/api/livros')
    ? environment.apiUrl.replace(/\/$/, '')
    : `${this.baseUrl}/api/livros`;
  private readonly storageKey = 'livros-angular';
  private readonly deletedIdsKey = 'livros-angular-excluidos';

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

  private carregarIdsExcluidos(): Set<number | string> {
    if (!this.storageDisponivel) {
      return new Set<number | string>();
    }

    try {
      const valorSalvo = window.localStorage.getItem(this.deletedIdsKey);
      if (!valorSalvo) {
        return new Set<number | string>();
      }

      const ids = JSON.parse(valorSalvo) as Array<number | string>;
      return new Set(Array.isArray(ids) ? ids : []);
    } catch {
      return new Set<number | string>();
    }
  }

  private persistirIdsExcluidos(ids: Set<number | string>): void {
    if (!this.storageDisponivel) {
      return;
    }

    window.localStorage.setItem(this.deletedIdsKey, JSON.stringify([...ids]));
  }

  async listar(): Promise<Livro[]> {
    try {
      const livros = await firstValueFrom(this.http.get<Livro[]>(this.apiUrl));
      if (Array.isArray(livros)) {
        const idsExcluidos = this.carregarIdsExcluidos();
        const livrosFormatados = livros
          .map((l) => ({ ...l, id: l.id ?? (l as any)._id }))
          .filter((livro) => !idsExcluidos.has(livro.id));

        this.livrosEmMemoria = livrosFormatados;
        this.persistirLocal(livrosFormatados);
        return livrosFormatados;
      }
    } catch (erro) {
      console.warn('Falha ao buscar livros da API MongoDB. Usando fallback local:', erro);
    }

    const idsExcluidos = this.carregarIdsExcluidos();
    this.livrosEmMemoria = this.livrosEmMemoria.filter((livro) => !idsExcluidos.has(livro.id));
    this.persistirLocal(this.livrosEmMemoria);
    return this.livrosEmMemoria;
  }

  async adicionar(livro: Livro): Promise<Livro> {
    // Remove o id temporário para o MongoDB gerar o próprio _id
    const { id, ...payload } = livro;

    try {
      const livroSalvo = await firstValueFrom(this.http.post<Livro>(this.apiUrl, payload));
      const livroFinal = { ...livroSalvo, id: livroSalvo.id ?? (livroSalvo as any)._id };

      this.livrosEmMemoria = [
        livroFinal,
        ...this.livrosEmMemoria.filter((item) => item.id !== livroFinal.id),
      ];
      this.persistirLocal(this.livrosEmMemoria);
      return livroFinal;
    } catch (erro) {
      console.warn('Falha ao salvar no MongoDB. Salvando localmente:', erro);
      const livroLocal = { ...livro, id: livro.id ?? Date.now() };
      this.livrosEmMemoria = [
        livroLocal,
        ...this.livrosEmMemoria.filter((item) => item.id !== livroLocal.id),
      ];
      this.persistirLocal(this.livrosEmMemoria);
      return livroLocal;
    }
  }

  async atualizarStatus(id: number | string, status: StatusLivro): Promise<Livro | undefined> {
    this.livrosEmMemoria = this.livrosEmMemoria.map((livro) =>
      livro.id === id ? { ...livro, status } : livro,
    );
    this.persistirLocal(this.livrosEmMemoria);

    try {
      return await firstValueFrom(this.http.patch<Livro>(`${this.apiUrl}/${id}`, { status }));
    } catch {
      return this.livrosEmMemoria.find((livro) => livro.id === id);
    }
  }

  async remover(id: number | string): Promise<void> {
    const idsExcluidos = this.carregarIdsExcluidos();
    idsExcluidos.add(id);
    this.persistirIdsExcluidos(idsExcluidos);

    this.livrosEmMemoria = this.livrosEmMemoria.filter((livro) => livro.id !== id);
    this.persistirLocal(this.livrosEmMemoria);

    try {
      await firstValueFrom(this.http.delete<void>(`${this.apiUrl}/${id}`));
    } catch {
      // Mantém a remoção local mesmo quando a API está antiga ou indisponível.
    }
  }

  async buscarPorId(id: number | string): Promise<Livro | undefined> {
    try {
      const livro = await firstValueFrom(this.http.get<Livro>(`${this.apiUrl}/${id}`));
      return { ...livro, id: livro.id ?? (livro as any)._id };
    } catch (erro) {
      const livroLocal = this.livrosEmMemoria.find((livro) => livro.id === id);
      if (livroLocal) {
        return livroLocal;
      }
      if (erro instanceof HttpErrorResponse && erro.status === 404) {
        return undefined;
      }
      throw erro;
    }
  }
}
