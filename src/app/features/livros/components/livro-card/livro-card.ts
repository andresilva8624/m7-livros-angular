import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Livro, StatusLivro } from '../../models/livro';
@Component({
  selector: 'app-livro-card',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './livro-card.html',
  styleUrl: './livro-card.css',
})
export class LivroCard {
  livro = input.required<Livro>();

  statusChange = output<{ id: number; status: StatusLivro }>();
  remover = output<number>();

  alterarStatus(event: Event): void {
    const valor = (event.target as HTMLSelectElement).value as StatusLivro;
    this.statusChange.emit({ id: this.livro().id, status: valor });
  }
}
