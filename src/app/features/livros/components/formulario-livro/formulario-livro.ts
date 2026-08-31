import { Component, input, output, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Livro } from '../../models/livro';

@Component({
  selector: 'app-formulario-livro',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './formulario-livro.html',
  styleUrl: './formulario-livro.css',
})
export class FormularioLivro implements OnInit {
  livro = input<Partial<Livro>>({
    titulo: '',
    descricao: '',
    status: 'aberto',
    autor: 'Autor Desconhecido',
    categoria: 'Sem Categoria',
    ano: new Date().getFullYear(),
  });

  salvar = output<Partial<Livro>>();
  cancelar = output<void>();

  novoLivro: Partial<Livro> = {
    titulo: '',
    descricao: '',
    status: 'aberto',
    autor: 'Autor Desconhecido',
    categoria: 'Sem Categoria',
    ano: new Date().getFullYear(),
  };

  ngOnInit(): void {
    this.novoLivro = { ...this.livro() };
  }

  salvarLivro(): void {
    if (!this.novoLivro.titulo || !this.novoLivro.descricao) {
      return;
    }

    this.salvar.emit({
      ...this.novoLivro,
      autor: this.novoLivro.autor || 'Autor Desconhecido',
      categoria: this.novoLivro.categoria || 'Sem Categoria',
      ano: this.novoLivro.ano || new Date().getFullYear(),
      status: this.novoLivro.status || 'aberto',
    });
  }
}
