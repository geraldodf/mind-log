import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, ParamMap, convertToParamMap, provideRouter } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { BehaviorSubject } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { PublicProfileComponent } from './public-profile.component';

describe('PublicProfileComponent', () => {
  let params: BehaviorSubject<ParamMap>;
  let profile: PublicProfileComponent;
  let http: HttpTestingController;
  let toastr: jasmine.SpyObj<ToastrService>;

  beforeEach(() => {
    params = new BehaviorSubject(convertToParamMap({ username: 'ana' }));
    toastr = jasmine.createSpyObj<ToastrService>('ToastrService', ['error']);
    TestBed.configureTestingModule({
      imports: [PublicProfileComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { paramMap: params } },
        { provide: AuthService, useValue: { getUsername: () => 'ana' } },
        { provide: ToastrService, useValue: toastr },
      ],
    });
    profile = TestBed.createComponent(PublicProfileComponent).componentInstance;
    http = TestBed.inject(HttpTestingController);
    profile.ngOnInit();
  });

  const request = (path: string) => http.expectOne(r => r.url.endsWith(path));
  const goTo = (username: string) => params.next(convertToParamMap({ username }));
  /** A tela pode cancelar o pedido antigo ou só ignorar a resposta: as duas coisas valem. */
  const answer = (pending: TestRequest, body: unknown, status = 200) => {
    if (!pending.cancelled) pending.flush(body as object, { status, statusText: String(status) });
  };
  const load = (username: string, isFollowing = false) => {
    answer(request(`/profiles/${username}`), { username, name: username, followersCount: 10 });
    answer(request(`/follows/${username}/stats`), { isFollowing });
    answer(request(`/profiles/${username}/media`), { content: [{ id: username }], totalPages: 1 });
  };

  it('loads the other profile when only the route parameter changes', () => {
    request('/profiles/ana');
    profile.currentPage = 3;

    goTo('bia');

    request('/profiles/bia');
    expect(profile.isOwnProfile).toBeFalse();
    expect(profile.currentPage).toBe(0);
  });

  it('ignores the profile of the previous user that answers late', () => {
    const late = request('/profiles/ana');
    goTo('bia');
    load('bia');

    answer(late, { username: 'ana', name: 'ana', followersCount: 1 });

    expect(profile.profile!.username).toBe('bia');
  });

  it('does not show the next profile as missing because the previous one was', () => {
    const late = request('/profiles/ana');
    goTo('bia');
    const next = request('/profiles/bia');

    answer(late, null, 404);
    answer(next, { username: 'bia', name: 'bia', followersCount: 10 });

    expect(profile.profileError).toBeNull();
  });

  it('ignores the numbers and the entries of the previous user that answer late', () => {
    answer(request('/profiles/ana'), { username: 'ana', name: 'ana', followersCount: 1 });
    const stats = request('/follows/ana/stats');
    const media = request('/profiles/ana/media');
    goTo('bia');
    load('bia');

    answer(stats, { isFollowing: true });
    answer(media, { content: [{ id: 'ana' }], totalPages: 7 });

    expect(profile.isFollowing).toBeFalse();
    expect(profile.media).toEqual([jasmine.objectContaining({ id: 'bia' })]);
    expect(profile.totalPages).toBe(1);
  });

  for (const status of [200, 500]) {
    it(`leaves the next profile alone when the follow of the previous one ends with ${status}`, () => {
      load('ana');
      profile.toggleFollow();
      const follow = http.expectOne(r => r.method === 'POST');
      goTo('bia');
      load('bia');
      profile.toggleFollow();

      answer(follow, null, status);

      expect(profile.isFollowing).toBeFalse();
      expect(profile.profile!.followersCount).toBe(10);
      expect(profile.followLoading).toBeTrue();
      expect(toastr.error).not.toHaveBeenCalled();
    });
  }
});
