import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  templateUrl: './login.html',
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly enviando = signal(false);
  protected readonly error = signal('');
  protected readonly formulario = inject(FormBuilder).nonNullable.group({
    correo: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  protected iniciarSesion(): void {
    if (this.formulario.invalid || this.enviando()) return;
    const { correo, password } = this.formulario.getRawValue();
    this.enviando.set(true);
    this.error.set('');
    this.auth.login(correo, password).pipe(
      finalize(() => this.enviando.set(false)),
    ).subscribe({
      next: () => void this.router.navigate(['/dashboard']),
      error: (fallo: unknown) => this.error.set(
        fallo instanceof Error ? fallo.message : 'No se pudo iniciar sesión.',
      ),
    });
  }
}
