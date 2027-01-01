import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { of } from 'rxjs';
import { ConfirmationDialogService } from '../../../services/confirmation-dialog.service';
import { MediaListComponent } from './media-list.component';

describe('MediaListComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [MediaListComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ToastrService, useValue: jasmine.createSpyObj<ToastrService>('ToastrService', ['success', 'error']) },
        { provide: ConfirmationDialogService, useValue: { confirm: () => of(true) } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  it('goes back a page when the last entry of the last page is deleted', () => {
    const list = TestBed.createComponent(MediaListComponent).componentInstance;
    const pageRequest = (page: string) =>
      http.expectOne(r => r.method === 'GET' && r.url.endsWith('/media') && r.params.get('page') === page);
    list.currentPage = 1;

    list.delete(5, 'Dune');
    http.expectOne(r => r.method === 'DELETE').flush(null);
    pageRequest('1').flush({ content: [], totalPages: 1, totalElements: 12 });
    pageRequest('0').flush({ content: [{ id: 1 }], totalPages: 1, totalElements: 12 });

    expect(list.currentPage).toBe(0);
    expect(list.items.length).toBe(1);
  });
});
