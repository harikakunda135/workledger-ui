import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { RoleService } from '../services/role.service';

export const adminGuard: CanActivateFn = () => {
  return inject(RoleService).isAdmin()
    ? true
    : inject(Router).createUrlTree(['/']);
};
