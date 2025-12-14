import { Component, NgZone } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { UserService } from 'src/app/services/user.service';
import { HttpErrorResponse } from '@angular/common/http';
import { ToastrService } from 'ngx-toastr'; 
@Component({
  selector: 'app-user-form',
  templateUrl: './user-form.component.html'
})
export class UserFormComponent {
  form: FormGroup;
  isLoading = false; 

  constructor(
    private fb: FormBuilder,
    private userService: UserService,
    private router: Router,
    private toastr: ToastrService, 
    private zone: NgZone 
  ) {
    this.form = this.fb.group({
      userName: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      gender: ['Male', Validators.required],
      role: ['User', Validators.required]
    });
  }

  onSubmit() {
    if (this.form.invalid || this.isLoading) {
      return;
    }

    this.isLoading = true;

    this.userService.createUser(this.form.value).subscribe({
      next: (response: { message: string }) => {
        this.isLoading = false;
        
       
        this.toastr.success(response.message || 'User created successfully!', 'Success');
        
       
        this.zone.run(() => {
          this.router.navigate(['/admin/dashboard']);
        });
      },
      error: (err: HttpErrorResponse) => {
        this.isLoading = false;
        
        
        let message = 'An unknown error occurred.';
        if (typeof err.error === 'string') {
          message = err.error;
        } else if (err.error?.message) {
          message = err.error.message;
        }
        
        this.toastr.error(message, 'Creation Failed');
        console.error('Create user failed', err);
      }
    });
  }

  onCancel() {
    this.router.navigate(['/admin/dashboard']);
  }
}