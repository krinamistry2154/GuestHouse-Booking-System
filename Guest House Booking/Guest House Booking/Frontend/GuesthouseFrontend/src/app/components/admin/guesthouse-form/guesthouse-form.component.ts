import { Component, OnInit, NgZone } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { GuesthouseService } from 'src/app/services/guesthouse.service';
import { RoomService, RoomDto, RoomCreateDto } from 'src/app/services/room.service';
import { HttpErrorResponse } from '@angular/common/http';
import { ToastrService } from 'ngx-toastr'; 

@Component({
  selector: 'app-guesthouse-form',
  templateUrl: './guesthouse-form.component.html'
})
export class GuesthouseFormComponent implements OnInit {
  
  guesthouseForm: FormGroup;
  isEditMode = false;
  currentId: number = 0;
  isLoading = false; 

  
  rooms: RoomDto[] = [];
  roomForm: FormGroup;
  isRoomEditMode = false;
  currentRoomId: number | null = null;
  

  constructor(
    private fb: FormBuilder,
    private guesthouseService: GuesthouseService,
    private roomService: RoomService, 
    private router: Router,
    private route: ActivatedRoute,
    private zone: NgZone, 
    private toastr: ToastrService,
  ) {
    // Form for Guesthouse
    this.guesthouseForm = this.fb.group({
      name: ['', Validators.required],
      location: ['', Validators.required],
      description: [''],
      imageUrl: ['']
    });

    // Form for Rooms
    this.roomForm = this.fb.group({
      roomName: ['', Validators.required],
      genderAllowed: ['Any', Validators.required]
    });
  }

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      if (params['id']) {
        
        this.isEditMode = true;
        this.currentId = +params['id'];
        
     
        this.guesthouseService.getById(this.currentId).subscribe(data => {
          this.guesthouseForm.patchValue(data);
        });

        
        this.loadRooms();
      }
     
    });
  }

 
  onGuesthouseSubmit() {
    if (this.guesthouseForm.invalid || this.isLoading) {
      return;
    }
    this.isLoading = true;

    if (this.isEditMode) {
    
      this.guesthouseService.update(this.currentId, this.guesthouseForm.value)
        .subscribe({
          next: () => {
            this.isLoading = false;
            this.toastr.success('Guesthouse updated successfully!', 'Success'); 
           
          },
          error: (err: HttpErrorResponse) => {
            this.isLoading = false; 
            this.toastr.error(err.error?.details || 'Update failed', 'Error'); 
          }
        });
    } else {
     
      this.guesthouseService.create(this.guesthouseForm.value)
        .subscribe({
          next: (newGuesthouse) => {
            this.isLoading = false;
            this.toastr.success('Guesthouse created! Redirecting...', 'Success'); 
            this.zone.run(() => {
              this.router.navigate(['/admin/room/new'], { 
                queryParams: { guesthouseId: newGuesthouse.guestHouseId } 
              });
            });
          },
          error: (err: HttpErrorResponse) => {
            this.isLoading = false;
            console.error('Guesthouse create failed:', err.error); 
            let errorMsg = err.error?.innerException || err.error?.details || 'Failed to create guesthouse.';
            this.toastr.error(errorMsg, 'Error');
          }
        });
    }
  }

 
  loadRooms() {
    this.roomService.getAllByGuesthouse(this.currentId).subscribe(data => {
      this.rooms = data;
    });
  }

  onRoomSubmit() {
    if (this.roomForm.invalid) return;

    const roomData: RoomCreateDto = {
      ...this.roomForm.value,
      guestHouseId: this.currentId 
    };

    if (this.isRoomEditMode && this.currentRoomId) {
      
      this.roomService.update(this.currentRoomId, roomData).subscribe(() => {
        this.resetRoomForm();
        this.loadRooms();
      });
    } else {
   
      this.roomService.create(roomData).subscribe(() => {
        this.resetRoomForm();
        this.loadRooms();
      });
    }
  }

  onEditRoom(room: RoomDto) {
    this.isRoomEditMode = true;
    this.currentRoomId = room.roomId;
    this.roomForm.patchValue(room);
  }

  onDeleteRoom(roomId: number) {
    if (confirm('Are you sure you want to delete this room? This will also delete all beds and associated bookings.')) {
      this.roomService.delete(roomId).subscribe(() => {
        this.loadRooms();
        this.resetRoomForm();
      });
    }
  }

  resetRoomForm() {
    this.isRoomEditMode = false;
    this.currentRoomId = null;
    this.roomForm.reset({ genderAllowed: 'Any' });
  }
  
  onCancel() {
    this.router.navigate(['/admin/guesthouses']);
  }
}