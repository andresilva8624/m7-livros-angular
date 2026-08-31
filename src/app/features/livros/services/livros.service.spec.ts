import '@angular/compiler';
import { HttpClient } from '@angular/common/http';
import { createEnvironmentInjector, runInInjectionContext } from '@angular/core';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LivrosService } from './livros.service';

describe('LivrosService', () => {
  let service: LivrosService;
  let httpMock: {
    get: ReturnType<typeof vi.fn>;
    post: ReturnType<typeof vi.fn>;
    patch: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    httpMock = {
      get: vi.fn(),
      post: vi.fn(),
      patch: vi.fn(),
      delete: vi.fn(),
    };

    const injector = createEnvironmentInjector(
      [{ provide: HttpClient, useValue: httpMock }],
      null as any,
    );

    service = runInInjectionContext(injector, () => new LivrosService());
  });

  it('deve listar os livros', async () => {
    httpMock.get.mockReturnValue(
      of([
        {
          id: 1,
          titulo: 'Dracula',
          autor: 'Bram Stoker',
          categoria: 'Terror',
          ano: 1897,
          status: 'aberto',
          descricao: 'Teste',
        },
      ]),
    );

    const livros = await service.listar();
    expect(livros).toHaveLength(1);
  });

  it('deve buscar um livro por id', async () => {
    httpMock.get.mockReturnValue(
      of({
        id: 1,
        titulo: 'Dracula',
        autor: 'Bram Stoker',
        categoria: 'Terror',
        ano: 1897,
        status: 'aberto',
        descricao: 'Teste',
      }),
    );

    const livro = await service.buscarPorId(1);
    expect(livro?.titulo).toBe('Dracula');
  });

  it('deve adicionar um novo livro', async () => {
    const novoLivro = {
      id: 4,
      titulo: 'Novo livro',
      descricao: 'Teste',
      autor: 'Andre',
      status: 'aberto',
      categoria: 'Teste',
      ano: 2024,
    } as const;

    httpMock.post.mockReturnValue(of(novoLivro));

    const livroSalvo = await service.adicionar({ ...novoLivro });
    expect(livroSalvo.id).toBe(4);
    expect(httpMock.post).toHaveBeenCalled();
  });

  it('deve alterar o status de um livro', async () => {
    httpMock.patch.mockReturnValue(
      of({
        id: 1,
        titulo: 'Dracula',
        autor: 'Bram Stoker',
        categoria: 'Terror',
        ano: 1897,
        status: 'concluido',
        descricao: 'Teste',
      }),
    );

    const livroAtualizado = await service.atualizarStatus(1, 'concluido');
    expect(livroAtualizado?.status).toBe('concluido');
  });

  it('deve excluir um livro', async () => {
    httpMock.delete.mockReturnValue(of(undefined));
    service['livrosEmMemoria'] = [
      {
        id: 1,
        titulo: 'Dracula',
        autor: 'Bram Stoker',
        categoria: 'Terror',
        ano: 1897,
        status: 'aberto',
        descricao: 'Teste',
      },
      {
        id: 2,
        titulo: 'O Senhor dos Anéis',
        autor: 'J. R. R. Tolkien',
        categoria: 'Fantasia',
        ano: 1954,
        status: 'em_andamento',
        descricao: 'Teste',
      },
    ];

    await service.remover(1);

    expect(service['livrosEmMemoria'].some((livro) => livro.id === 1)).toBe(false);
  });
});
