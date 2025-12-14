import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';

export interface UserCreateDto {
  userName: string;
  email: string;
  gender: string;
  role: string; 
}

@Injectable({
  providedIn: 'root'
})
export class UserService {

  private apiUrl = environment.apiUrl + '/Auth';

  constructor(private http: HttpClient) { }

  createUser(user: UserCreateDto): Observable<any> {
    return this.http.post(`${this.apiUrl}/create-user`, user);
  }
}