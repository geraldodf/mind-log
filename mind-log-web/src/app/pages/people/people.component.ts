import { Component, inject, OnInit, OnDestroy, ChangeDetectionStrategy } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subject, catchError, debounceTime, distinctUntilChanged, switchMap, of, takeUntil } from 'rxjs';
import { ToastrService } from 'ngx-toastr';
import { UserService } from '../../services/user.service';
import { FollowService } from '../../services/follow.service';
import { AuthService } from '../../services/auth.service';
import { UserSearchResult } from '../../models/user/user-search-result.interface';
import { AvatarPlaceholderComponent } from '../../shared/ui/avatar/avatar.component';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { BtnComponent, CardComponent, EmptyStateComponent, FormInputComponent, LoadErrorComponent, PageHeaderComponent, PaginationComponent, SkeletonComponent } from '../../shared/ui';
import { I18nService } from '../../services/i18n.service';

@Component({
  selector: 'app-people',
  imports: [
    FormsModule,
    RouterLink,
    AvatarPlaceholderComponent,
    TranslatePipe,
    CardComponent,
    PageHeaderComponent,
    EmptyStateComponent,
    LoadErrorComponent,
    SkeletonComponent,
    BtnComponent,
    FormInputComponent,
    PaginationComponent
],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './people.component.html',
})
export class PeopleComponent implements OnInit, OnDestroy {
  private readonly userService = inject(UserService);
  private readonly i18n = inject(I18nService);
  private readonly followService = inject(FollowService);
  private readonly authService = inject(AuthService);
  private readonly toastr = inject(ToastrService);
  private readonly destroy$ = new Subject<void>();
  private readonly search$ = new Subject<string>();

  query = '';
  results: UserSearchResult[] = [];
  loading = false;
  searched = false;
  loadError = false;
  totalPages = 0;
  currentPage = 0;
  currentUsername = '';
  followLoading = new Set<number>();

  ngOnInit(): void {
    this.currentUsername = this.authService.getUsername();

    this.search$
      .pipe(
        debounceTime(350),
        distinctUntilChanged(),
        switchMap(q => {
          const trimmed = q.trim();
          if (!trimmed) {
            this.results = [];
            this.searched = false;
            this.loading = false;
            return of(null);
          }
          this.loading = true;
          this.loadError = false;
          this.currentPage = 0;
          return this.userService.searchUsers(trimmed, 0).pipe(
            catchError(() => { this.loadError = true; return of(null); })
          );
        }),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: page => {
          if (page) {
            this.results = page.content;
            this.totalPages = page.totalPages;
            this.searched = true;
          }
          this.loading = false;
        }
      });
  }

  onQueryChange(): void {
    this.search$.next(this.query);
  }

  loadPage(p: number): void {
    if (p < 0 || p >= this.totalPages || this.loading) return;
    this.fetchPage(p);
  }

  /** Repete a busca atual depois de uma falha. */
  retry(): void {
    this.fetchPage(this.currentPage);
  }

  toggleFollow(user: UserSearchResult): void {
    if (this.followLoading.has(user.id)) return;
    this.followLoading.add(user.id);
    const obs = user.isFollowing
      ? this.followService.unfollow(user.username)
      : this.followService.follow(user.username);
    obs.subscribe({
      next: () => { user.isFollowing = !user.isFollowing; this.followLoading.delete(user.id); },
      error: () => { this.toastr.error(this.i18n.t('toast.actionFailed')); this.followLoading.delete(user.id); }
    });
  }

  isOwnProfile(username: string): boolean {
    return username === this.currentUsername;
  }

  isFollowLoading(id: number): boolean {
    return this.followLoading.has(id);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private fetchPage(p: number): void {
    this.loading = true;
    this.loadError = false;
    this.currentPage = p;
    this.userService.searchUsers(this.query.trim(), p).subscribe({
      next: page => { this.results = page.content; this.totalPages = page.totalPages; this.searched = true; this.loading = false; },
      error: () => { this.loadError = true; this.loading = false; }
    });
  }
}
