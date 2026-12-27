import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { App } from './app';
import { AuthService, WorkLedgerAccount } from './services/auth.service';

describe('App', () => {
  const authServiceMock = {
    isAuthenticated: signal(false),
    isDemoMode: signal(false),
    account: signal<WorkLedgerAccount | null>(null),
    displayName: signal(''),
    login: vi.fn(),
    enterDemo: vi.fn(),
    logout: vi.fn()
  };

  beforeEach(async () => {
    authServiceMock.isAuthenticated.set(false);
    authServiceMock.isDemoMode.set(false);
    authServiceMock.account.set(null);
    authServiceMock.displayName.set('');

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceMock }
      ],
    })
      .compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render the application brand', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.public-brand')?.textContent).toContain('FlowLedger');
  });

  it('offers Microsoft sign-in and demo mode', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Sign in with Microsoft');
    expect(compiled.textContent).toContain('Explore demo');
  });

  it('warns when demo mode is active', () => {
    authServiceMock.isAuthenticated.set(true);
    authServiceMock.isDemoMode.set(true);
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.demo-banner')?.textContent).toContain('simulated');
  });
});
