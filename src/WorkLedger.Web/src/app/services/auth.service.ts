import { EnvironmentInjector, Injectable, computed, signal } from '@angular/core';
import type { MsalService } from '@azure/msal-angular';
import type { AccountInfo, AuthenticationResult } from '@azure/msal-browser';
import { firstValueFrom, from, map, Observable, switchMap, throwError } from 'rxjs';
import {
  loginRequest,
  workLedgerApiApplicationId,
  workLedgerApiScope
} from '../core/msal-config';

export interface WorkLedgerAccount {
  name: string;
  username: string;
  roles: string[];
  actorUserId: string | null;
}

interface WorkLedgerTokenClaims {
  aud?: unknown;
  ver?: unknown;
  scp?: unknown;
  roles?: unknown;
  oid?: unknown;
  sub?: unknown;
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
  private msalService: MsalService | null = null;
  private msalServicePromise: Promise<MsalService> | null = null;

  readonly isAuthenticated = this.authenticatedSignal.asReadonly();
  readonly isDemoMode = this.demoModeSignal.asReadonly();
  readonly account = this.accountSignal.asReadonly();
  readonly displayName = computed(() => {
    const account = this.accountSignal();
    return account?.name || account?.username || '';
  });

  constructor(private readonly injector: EnvironmentInjector) {}

  async initialize(): Promise<void> {
    if (sessionStorage.getItem(DEMO_SESSION_KEY) === 'true') {
      this.setDemoAccount();
      return;
    }

    const msal = await this.getMsalService();
    const result = await firstValueFrom(msal.handleRedirectObservable());
    const account = result?.account
      ?? msal.instance.getActiveAccount()
      ?? msal.instance.getAllAccounts()[0]
      ?? null;

    if (!account) {
      this.clearAccount();
      return;
    }

    try {
      const tokenResult = result ?? await firstValueFrom(
        msal.acquireTokenSilent({
          scopes: [workLedgerApiScope],
          account
        })
      );
      this.setEntraAccount(account, tokenResult);
    } catch (error) {
      if ((await import('../core/msal-provider')).isInteractionRequired(error)) {
        this.clearAccount();
        return;
      }
      throw error;
    }
  }

  login(): void {
    this.clearDemoSession();
    void this.getMsalService().then(msal => firstValueFrom(msal.loginRedirect({
      ...loginRequest, redirectStartPage: window.location.href
    })));
  }

  enterDemo(): void {
    this.msalService?.instance.setActiveAccount(null);
    sessionStorage.setItem(DEMO_SESSION_KEY, 'true');
    this.setDemoAccount();
  }

  getApiAccessToken(): Observable<string> {
    return from(this.getMsalService()).pipe(switchMap(msal => {
      const account = msal.instance.getActiveAccount() ?? msal.instance.getAllAccounts()[0];
      if (!account) {
        return throwError(() => new Error('Sign in with Microsoft before calling the WorkLedger API.'));
      }
      return msal.acquireTokenSilent({ scopes: [workLedgerApiScope], account });
    }), map((result) => {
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

    void this.getMsalService().then(msal => firstValueFrom(msal.logoutRedirect({
      account: msal.instance.getActiveAccount() ?? undefined,
      postLogoutRedirectUri: window.location.origin
    })));
  }

  private setEntraAccount(account: AccountInfo, tokenResult: AuthenticationResult): void {
    this.msalService?.instance.setActiveAccount(account);
    const roles = this.getRoles(tokenResult);
    const claims = this.getTokenClaims(tokenResult);
    const actorUserId = typeof claims.oid === 'string'
      ? claims.oid
      : typeof claims.sub === 'string' ? claims.sub : null;
    const accountState: WorkLedgerAccount = {
      name: account.name || account.username,
      username: account.username,
      roles,
      actorUserId
    };

    this.storeAccount(accountState, false);
  }

  private setDemoAccount(): void {
    this.storeAccount({
      name: 'Demo User',
      username: 'demo@example.com',
      actorUserId: 'user-123',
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

  private getMsalService(): Promise<MsalService> {
    if (!this.msalServicePromise) {
      this.msalServicePromise = import('../core/msal-provider').then(({ createMsalService }) => {
        this.msalService = createMsalService(this.injector);
        return this.msalService;
      }).catch(error => {
        this.msalServicePromise = null;
        throw error;
      });
    }
    return this.msalServicePromise;
  }
}
