import { Component, OnInit } from '@angular/core';
import { BookingDto, BookingService } from 'src/app/services/booking.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-booking-list',
  templateUrl: './booking-list.component.html'
})
export class BookingListComponent implements OnInit {
  allBookings: BookingDto[] = []; 
  filteredBookings: BookingDto[] = []; 
  currentFilter: string = 'Pending'; 
  
 
  processingBookingId: number | null = null; 
  processingAction: 'Approve' | 'Reject' | null = null;

  
  rejectingBookingId: number | null = null; 
  rejectionRemark: string = ''; 

  constructor(
    private bookingService: BookingService,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    this.loadBookings();
  }

  loadBookings(): void {
    this.bookingService.getAllBookings().subscribe(data => {
      this.allBookings = data;
      this.applyFilter();
    });
  }

  setFilter(status: string) {
    this.currentFilter = status;
    this.applyFilter();
    
    this.cancelReject(); 
  }

  applyFilter() {
    if (this.currentFilter === 'All') {
      this.filteredBookings = [...this.allBookings];
    } else {
      this.filteredBookings = this.allBookings.filter(b => b.status === this.currentFilter);
    }
  }


  onApprove(id: number): void {
    if (this.processingBookingId !== null) return;

    this.processingBookingId = id;
    this.processingAction = 'Approve';

    this.bookingService.approveBooking(id).subscribe({
      next: () => {
        this.toastr.success('Booking Approved Successfully!', 'Approved');
        this.loadBookings();
        this.resetProcessingState();
      },
      error: (err) => {
        this.toastr.error('Failed to approve booking.', 'Error');
        this.resetProcessingState();
      }
    });
  }

  

 
  initiateReject(id: number): void {
  
    this.rejectingBookingId = id;
    this.rejectionRemark = ''; 
  }

 
  cancelReject(): void {
    this.rejectingBookingId = null;
    this.rejectionRemark = '';
  }

 
  confirmReject(id: number): void {
    if (!this.rejectionRemark.trim()) {
      this.toastr.warning('Please enter a reason for rejection.', 'Reason Required');
      return;
    }

    if (this.processingBookingId !== null) return;

    this.processingBookingId = id;
    this.processingAction = 'Reject';

    this.bookingService.rejectBooking(id, { remarks: this.rejectionRemark }).subscribe({
      next: () => {
        this.toastr.warning('Booking Rejected.', 'Rejected');
        this.loadBookings();
        this.resetProcessingState();
        this.cancelReject(); 
      },
      error: (err) => {
        this.toastr.error('Failed to reject booking.', 'Error');
        this.resetProcessingState();
      }
    });
  }

  resetProcessingState() {
    this.processingBookingId = null;
    this.processingAction = null;
  }
}