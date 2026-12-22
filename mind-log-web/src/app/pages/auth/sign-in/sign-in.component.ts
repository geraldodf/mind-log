import {TranslatePipe} from '../../../pipes/translate.pipe';
import {Component, inject, OnInit, ChangeDetectionStrategy} from '@angular/core';
import {Router} from "@angular/router";
import {AuthService} from "../../../services/auth.service";
import {FormBuilder, ReactiveFormsModule, Validators} from "@angular/forms";

import {BtnComponent, FormInputComponent} from "../../../shared/ui";
import {BrandMarkComponent} from '../../../shared/ui/brand-mark/brand-mark.component';
import {TextLinkComponent} from '../../../shared/ui/text-link/text-link.component';
import {AlertComponent} from '../../../shared/ui/alert/alert.component';
import {GoogleSignInComponent} from '../../../shared/ui/google-sign-in/google-sign-in.component';
import {LegalLinksComponent} from '../../legal/legal-links/legal-links.component';

@Component({
  selector: 'app-sign-in',
  imports: [GoogleSignInComponent, AlertComponent, TextLinkComponent, BrandMarkComponent, TranslatePipe, ReactiveFormsModule, BtnComponent, FormInputComponent, LegalLinksComponent],
  templateUrl: './sign-in.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './sign-in.component.scss'
})
export class SignInComponent implements OnInit {

  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  invalidLogin: boolean = false;
  /** Falha que não é credencial errada (rede, servidor): mensagem já traduzida. */
  loginError: string | null = null;
  submitting = false;


  form = this.formBuilder.group({
    username: ['', [Validators.required]],
    password: ['' , [Validators.required, Validators.minLength(5)]],
  });

  ngOnInit(): void {
    if (this.authService.isLogged()) {
      this.router.navigateByUrl('/');
    }
  }

  onSubmit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.submitting) return;

    this.submitting = true;
    this.invalidLogin = false;
    this.loginError = null;
    this.authService.signIn(this.form.controls.username.value, this.form.controls.password.value).subscribe({
      next: data => {
        this.authService.signInStoreToken(data);
      },
      error: err => {
        this.submitting = false;
        if (err?.status === 401 || err?.status === 403) this.invalidLogin = true;
        else this.loginError = err?.error ?? null;
      },
      complete: () => {
        this.router.navigateByUrl("/");
      }
    });
  }
}
