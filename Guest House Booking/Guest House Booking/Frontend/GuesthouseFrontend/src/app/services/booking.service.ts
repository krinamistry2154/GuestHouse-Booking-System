import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';


export interface BookingDto {
  bookingId: number;
  userName: string;
  guestHouseName: string;
  roomName: string;
  bedNumber: string;
  dateFrom: Date;
  dateTo: Date;
  status: string;
  remarks: string;
  createdDate: Date;
}

export interface BookingRejectDto {
  remarks: string;
}

export interface BookingCreateDto {
  guestHouseId: number;
  roomId: number;
  bedId: number;
  dateFrom: Date;
  dateTo: Date;
}


export interface FormGuestHouseDto {
  guestHouseId: number;
  name: string;
  location: string;
  description: string;
  imageUrl: string; 
}


export interface FormRoomDto {
  roomId: number;
  roomName: string;
  genderAllowed: string;
}


export interface FormBedDto {
  bedId: number;
  bedNumber: string;
}


@Injectable({
  providedIn: 'root'
})
export class BookingService {
  private apiUrl = environment.apiUrl + '/Booking';

  constructor(private http: HttpClient) { }


  getAllBookings(): Observable<BookingDto[]> {
    return this.http.get<BookingDto[]>(`${this.apiUrl}/all`);
  }

  approveBooking(id: number): Observable<any> {
    return this.http.put(`${this.apiUrl}/approve/${id}`, {});
  }

  rejectBooking(id: number, dto: BookingRejectDto): Observable<any> {
    return this.http.put(`${this.apiUrl}/reject/${id}`, dto);
  }


  

  getMyBookings(): Observable<BookingDto[]> {
    return this.http.get<BookingDto[]>(`${this.apiUrl}/my-bookings`);
  }


  createBooking(dto: BookingCreateDto): Observable<any> {
    return this.http.post(`${this.apiUrl}/create`, dto);
  }

  getGuesthouseList(): Observable<FormGuestHouseDto[]> {
    return this.http.get<FormGuestHouseDto[]>(`${this.apiUrl}/guesthouses`);
  }


  getRoomsByGuesthouse(guesthouseId: number): Observable<FormRoomDto[]> {
    return this.http.get<FormRoomDto[]>(`${this.apiUrl}/rooms-by-guesthouse/${guesthouseId}`);
  }


  getAvailableBeds(roomId: number, dateFrom: string, dateTo: string): Observable<FormBedDto[]> {

    
    const params = new HttpParams()
      .set('roomId', roomId.toString())
      .set('dateFrom', dateFrom) 
      .set('dateTo', dateTo);    

    return this.http.get<FormBedDto[]>(`${this.apiUrl}/available-beds`, { params });
  }
}