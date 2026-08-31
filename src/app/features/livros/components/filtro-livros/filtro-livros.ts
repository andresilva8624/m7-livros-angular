import { Component, input, output } from '@angular/core';
import { StatusLivro } from '../../models/livro';

@Component({
  selector: 'app-filtro-livros',
  standalone: true,
  templateUrl: './filtro-livros.html',
  styleUrl: './filtro-livros.css',
})
export class FiltroLivros {
  pesquisa = input.required<string>();
  status = input.required<StatusLivro | 'todos'>();
  categoria = input<string>('todas');
  categorias = input<string[]>([]);

  pesquisaChange = output<string>();
  statusChange = output<StatusLivro | 'todos'>();
  categoriaChange = output<string>();

  alterarPesquisa(event: Event): void {
    const valor = (event.target as HTMLInputElement).value;

    this.pesquisaChange.emit(valor);
  }

  alterarStatus(event: Event): void {
    const valor = (event.target as HTMLSelectElement).value as StatusLivro | 'todos';

    this.statusChange.emit(valor);
  }

  alterarCategoria(event: Event): void {
    const valor = (event.target as HTMLSelectElement).value;

    this.categoriaChange.emit(valor);
  }
}
