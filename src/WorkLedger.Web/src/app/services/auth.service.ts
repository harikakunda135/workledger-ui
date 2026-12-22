import { Injectable, computed, signal } from '@angular/core';
import { MsalService } from '@azure/msal-angular';
import { AccountInfo, AuthenticationResult, InteractionRequiredAuthError } from '@azure/msal-browser';
import { firstValueFrom, map, Observable, throwError } from 'rxjs';
import {
  loginRequest,
  workLedgerApiApplicationId,
  workLedgerApiScope
} from '../core/msal-config';

export interface WorkLedgerAccount {
  name: string;
  username: string;
  roles: string[];
}

interface WorkLedgerTokenClaims {
  aud?: unknown;
  ver?: unknown;
  scp?: unknown;
  roles?: unknown;
}

const DEMO_SESSION_KEY = 'workledger-demo-session';
const CURRENT_USER_KEY = 'currentUser';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly authenticatedSignal = signal(false);
  private readonly demoModeSignal = signal(false);
  private readonly accountSignal = signal<WorkLedgerAccount | null>(null);

  readonly isAuthenticated = this.authenticatedSignal.asReadonly();
  readonly isDemoMode = this.demoModeSignal.asReadonly();
  readonly account = this.accountSignal.asReadonly();
  readonly displayName = computed(() => {
    const account = this.accountSignal();
    return account?.name || account?.username || '';
  });

  constructor(private readonly msalService: MsalService) {}

  async initialize(): Promise<void> {
    if (sessionStorage.getItem(DEMO_SESSION_KEY) === 'true') {
      this.setDemoAccount();
      return;
    }

    const result = await firstValueFrom(
      this.msalService.handleRedirectObservable()
    );
    const account = result?.account
      ?? this.msalService.instance.getActiveAccount()
      ?? this.msalService.instance.getAllAccounts()[0]
      ?? null;

    if (!account) {
      this.clearAccount();
      return;
    }

    try {
      const tokenResult = result ?? await firstValueFrom(
        this.msalService.acquireTokenSilent({
          scopes: [workLedgerApiScope],
          account
        })
      );
      this.setEntraAccount(account, tokenResult);
    } catch (error) {
      if (error instanceof InteractionRequiredAuthError) {
        this.clearAccount();
        return;
      }
      throw error;
    }
  }

  login(): void {
    this.clearDemoSession();
    void firstValueFrom(this.msalService.loginRedirect({
      ...loginRequest,
      redirectStartPage: window.location.href
    }));
  }

  enterDemo(): void {
    this.msalService.instance.setActiveAccount(null);
    sessionStorage.setItem(DEMO_SESSION_KEY, 'true');
    this.setDemoAccount();
  }

  getApiAccessToken(): Observable<string> {
    const account = this.msalService.instance.getActiveAccount()
      ?? this.msalService.instance.getAllAccounts()[0];

    if (!account) {
      return throwError(() => new Error('Sign in with Microsoft before calling the WorkLedger API.'));
    }

    return this.msalService.acquireTokenSilent({
      scopes: [workLedgerApiScope],
      account
    }).pipe(map((result) => {
      const claims = this.getTokenClaims(result);
      if (claims.aud !== workLedgerApiApplicationId || claims.ver !== '2.0') {
        console.warn('[WorkLedger] API access-token does not match the configured API', {
          audience: claims.aud,
          expectedAudience: workLedgerApiApplicationId,
          tokenVersion: claims.ver,
          scopes: claims.scp,
          hasRoles: Array.isArray(claims.roles) && claims.roles.length > 0
        });
      }
      return result.accessToken;
    }));
  }

  logout(): void {
    if (this.demoModeSignal()) {
      this.clearDemoSession();
      this.clearAccount();
      return;
    }

    const account = this.msalService.instance.getActiveAccount();
    void firstValueFrom(this.msalService.logoutRedirect({
      account: account ?? undefined,
      postLogoutRedirectUri: window.location.origin
    }));
  }

  private setEntraAccount(account: AccountInfo, tokenResult: AuthenticationResult): void {
    this.msalService.instance.setActiveAccount(account);
    const roles = this.getRoles(tokenResult);
    const accountState: WorkLedgerAccount = {
      name: account.name || account.username,
      username: account.username,
      roles
    };

    this.storeAccount(accountState, false);
  }

  private setDemoAccount(): void {
    this.storeAccount({
      name: 'Demo User',
      username: 'demo@example.com',
      roles: [
        'WorkLedger.Admin',
        'WorkLedger.Reader',
        'WorkLedger.Writer',
        'WorkLedger.Reviewer'
      ]
    }, true);
  }

  private storeAccount(account: WorkLedgerAccount, demoMode: boolean): void {
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(account));
    this.accountSignal.set(account);
    this.demoModeSignal.set(demoMode);
    this.authenticatedSignal.set(true);
  }

  private clearAccount(): void {
    localStorage.removeItem(CURRENT_USER_KEY);
    this.accountSignal.set(null);
    this.authenticatedSignal.set(false);
    this.demoModeSignal.set(false);
  }

  private clearDemoSession(): void {
    sessionStorage.removeItem(DEMO_SESSION_KEY);
  }

  private getRoles(result: AuthenticationResult): string[] {
    const claims = this.getTokenClaims(result);

    return Array.isArray(claims.roles)
      ? claims.roles.filter((role): role is string => typeof role === 'string')
      : [];
  }

  private getTokenClaims(result: AuthenticationResult): WorkLedgerTokenClaims {
    const payload = result.accessToken.split('.')[1];
    if (!payload) {
      return {};
    }

    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    return JSON.parse(atob(padded)) as WorkLedgerTokenClaims;
  }
}
