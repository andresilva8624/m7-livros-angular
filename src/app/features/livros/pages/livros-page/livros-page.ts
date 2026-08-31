import { Component, OnInit, computed, inject, signal } from '@angular/core';

import { FiltroLivros } from '../../components/filtro-livros/filtro-livros';
import { FormularioLivro } from '../../components/formulario-livro/formulario-livro';
import { ListaLivros } from '../../components/lista-livros/lista-livros';
import { Livro, StatusLivro } from '../../models/livro';
import { LivrosService } from '../../services/livros.service';

@Component({
  selector: 'app-livros-page',
  standalone: true,
  imports: [FiltroLivros, ListaLivros, FormularioLivro],
  templateUrl: './livros-page.html',
  styleUrl: './livros-page.css',
})
export class LivrosPage implements OnInit {
  private readonly livrosService = inject(LivrosService);

  readonly livros = signal<Livro[]>([]);

  readonly pesquisa = signal('');

  readonly filtroStatus = signal<StatusLivro | 'todos'>('todos');

  readonly filtroCategoria = signal('todas');

  readonly carregando = signal(false);

  readonly erro = signal<string | null>(null);

  readonly exibirFormulario = signal(false);

  readonly temaEscuro = signal(false);

  novoLivro: Partial<Livro> = {
    titulo: '',
    descricao: '',
    status: 'aberto',
    autor: 'Autor Desconhecido',
    categoria: 'Sem Categoria',
    ano: new Date().getFullYear(),
  };

  readonly categoriasDisponiveis = computed(() => {
    const categorias = this.livros()
      .map((livro) => livro.categoria)
      .filter(Boolean);
    return [...new Set(categorias)].sort((a, b) => a.localeCompare(b));
  });

  readonly livrosFiltrados = computed(() => {
    const termo = this.pesquisa().trim().toLowerCase();
    const status = this.filtroStatus();
    const categoria = this.filtroCategoria();

    return this.livros().filter((livro) => {
      const correspondeTexto =
        termo === '' ||
        livro.titulo.toLowerCase().includes(termo) ||
        livro.autor.toLowerCase().includes(termo) ||
        livro.categoria.toLowerCase().includes(termo);

      const correspondeCategoria = categoria === 'todas' || livro.categoria === categoria;
      const correspondeStatus = status === 'todos' || livro.status === status;

      return correspondeTexto && correspondeCategoria && correspondeStatus;
    });
  });

  ngOnInit(): void {
    void this.carregarLivros();
  }

  async carregarLivros(): Promise<void> {
    this.carregando.set(true);
    this.erro.set(null);

    try {
      const dados = await this.livrosService.listar();
      this.livros.set(dados);
    } catch {
      this.erro.set('Não foi possível carregar os livros.');
    } finally {
      this.carregando.set(false);
    }
  }

  atualizarPesquisa(valor: string): void {
    this.pesquisa.set(valor);
  }

  atualizarStatus(valor: StatusLivro | 'todos'): void {
    this.filtroStatus.set(valor);
  }

  atualizarCategoria(valor: string): void {
    this.filtroCategoria.set(valor);
  }

  alternarFormulario(): void {
    this.exibirFormulario.update((exibir) => !exibir);
  }

  alternarTema(): void {
    this.temaEscuro.update((ativo) => !ativo);
    document.body.classList.toggle('dark-theme', this.temaEscuro());
  }

  async salvarLivro(livro?: Partial<Livro>): Promise<void> {
    const livroParaSalvar = livro ?? this.novoLivro;

    if (!livroParaSalvar.titulo || !livroParaSalvar.descricao) {
      return;
    }

    try {
      await this.livrosService.adicionar({
        id: Date.now(),
        autor: livroParaSalvar.autor || 'Autor Desconhecido',
        titulo: livroParaSalvar.titulo,
        categoria: livroParaSalvar.categoria || 'Sem Categoria',
        ano: livroParaSalvar.ano || new Date().getFullYear(),
        descricao: livroParaSalvar.descricao,
        status: livroParaSalvar.status || 'aberto',
      });

      this.novoLivro = {
        titulo: '',
        descricao: '',
        status: 'aberto',
        autor: 'Autor Desconhecido',
        categoria: 'Sem Categoria',
        ano: new Date().getFullYear(),
      };
      this.exibirFormulario.set(false);
      await this.carregarLivros();
    } catch {
      this.erro.set('Não foi possível salvar o livro no momento.');
    }
  }

  async alterarStatusLivro(id: number, status: StatusLivro): Promise<void> {
    try {
      await this.livrosService.atualizarStatus(id, status);
      await this.carregarLivros();
    } catch {
      this.erro.set('Não foi possível alterar o status do livro.');
    }
  }

  async excluirLivro(id: number): Promise<void> {
    try {
      await this.livrosService.remover(id);
      await this.carregarLivros();
    } catch {
      this.erro.set('Não foi possível excluir o livro.');
    }
  }
}
