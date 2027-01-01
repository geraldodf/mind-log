import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { JWT_OPTIONS, JwtHelperService } from '@auth0/angular-jwt';
import { ToastrService } from 'ngx-toastr';
import { AppShellComponent } from '../shared/layout/app-shell/app-shell.component';
import { AuthService } from './auth.service';
import { NotificationService } from './notification.service';

describe('NotificationService', () => {
  let http: HttpTestingController;
  let shell: AppShellComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AppShellComponent],
      providers: [
        provideRouter([{ path: 'login', children: [] }]),
        provideHttpClient(),
        provideHttpClientTesting(),
        JwtHelperService,
        { provide: JWT_OPTIONS, useValue: {} },
        { provide: ToastrService, useValue: jasmine.createSpyObj<ToastrService>('ToastrService', ['error']) },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    shell = TestBed.createComponent(AppShellComponent).componentInstance;
  });

  it('updates the number on the menu when a notification is read on another screen', () => {
    const service = TestBed.inject(NotificationService);
    service.refreshUnreadCount();
    http.expectOne(r => r.url.endsWith('/unread-count')).flush(2);
    expect(shell.unreadCount).toBe(2);

    service.markAsRead(7).subscribe();
    http.expectOne(r => r.method === 'PATCH').flush(null);
    http.expectOne(r => r.url.endsWith('/unread-count')).flush(1);

    expect(shell.unreadCount).toBe(1);
  });

  const countRequest = (r: { url: string }) => r.url.endsWith('/unread-count');

  it('forgets the number when the session ends, the answer still on the way included', () => {
    const service = TestBed.inject(NotificationService);
    service.refreshUnreadCount();
    http.expectOne(countRequest).flush(3);
    service.refreshUnreadCount();
    const pending = http.expectOne(countRequest);

    TestBed.inject(AuthService).expireSession();
    if (!pending.cancelled) pending.flush(3);

    expect(service.unreadCount()).toBe(0);
  });

  it('is not undone by a count asked before everything was marked as read', () => {
    const service = TestBed.inject(NotificationService);
    service.refreshUnreadCount();
    const stale = http.expectOne(countRequest);

    service.markAllAsRead().subscribe();
    http.expectOne(r => r.method === 'PATCH').flush(null);
    http.match(countRequest).forEach(r => r.flush(0));
    if (!stale.cancelled) stale.flush(5);

    expect(service.unreadCount()).toBe(0);
  });

  it('keeps the failure of the bell apart from an empty list and asks again', () => {
    shell.openNotifications();
    http.expectOne(r => r.url.includes('/notifications?')).flush(null, { status: 500, statusText: 'Error' });
    expect(shell.notifError).toBeTrue();

    shell.openNotifications();
    http.expectOne(r => r.url.includes('/notifications?')).flush({ content: [{ id: 1 }] });

    expect(shell.notifError).toBeFalse();
    expect(shell.recentNotifications.length).toBe(1);
  });
});
