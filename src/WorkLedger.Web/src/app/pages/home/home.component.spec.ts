import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { RoleService } from '../../services/role.service';
import { WorkLedgerApiService } from '../../services/workledger-api.service';
import { HomeComponent } from './home.component';

describe('HomeComponent dashboard', () => {
  const authenticated = signal(false);
  const api = {
    getSubmissions: vi.fn(),
    getTemplates: vi.fn()
  };

  beforeEach(async () => {
    authenticated.set(false);
    api.getSubmissions.mockReturnValue(of([]));
    api.getTemplates.mockReturnValue(of([]));
    await TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: {
          isAuthenticated: authenticated, displayName: () => 'Demo User',
          enterDemo: () => authenticated.set(true)
        } },
        { provide: RoleService, useValue: { updateRoles: vi.fn() } },
        { provide: WorkLedgerApiService, useValue: api }
      ]
    }).compileComponents();
  });

  it('loads the dashboard when authentication changes outside the home component', () => {
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    expect(api.getSubmissions).not.toHaveBeenCalled();
    authenticated.set(true);
    fixture.detectChanges();
    expect(api.getSubmissions).toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain("You're all caught up");
  });

  it('shows an error instead of an empty queue when loading fails', () => {
    api.getSubmissions.mockReturnValue(throwError(() => new Error('unavailable')));
    authenticated.set(true);
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Could not load the dashboard');
    expect(fixture.nativeElement.textContent).not.toContain("You're all caught up");
  });
});
