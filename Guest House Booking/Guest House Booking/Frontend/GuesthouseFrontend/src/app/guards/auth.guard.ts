import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isLoggedIn()) {
    
    const requiredRole = route.data['role'];
    const userRole = authService.getRole();

    if (requiredRole && userRole !== requiredRole) {
   
      if (userRole === 'Admin') {
        return router.createUrlTree(['/admin-dashboard']);
      } else {
        return router.createUrlTree(['/my-bookings']);
      }
    }

    
    return true;
  }


  return router.createUrlTree(['/login']);
};