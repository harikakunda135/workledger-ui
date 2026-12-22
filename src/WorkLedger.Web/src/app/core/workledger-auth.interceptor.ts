import { inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { switchMap } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { workLedgerApiBaseUrl } from './msal-config';

export const workLedgerAuthInterceptor: HttpInterceptorFn = (request, next) => {
  const isWorkLedgerApiRequest =
    request.url === workLedgerApiBaseUrl
    || request.url.startsWith(`${workLedgerApiBaseUrl}/`);

  if (!isWorkLedgerApiRequest) {
    return next(request);
  }

  return inject(AuthService).getApiAccessToken().pipe(
    switchMap((accessToken) => next(request.clone({
      setHeaders: {
        Authorization: `Bearer ${accessToken}`
      }
    })))
  );
};
