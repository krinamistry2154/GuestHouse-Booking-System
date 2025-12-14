import { Component, OnInit, NgZone } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { BedService, BedCreateDto, BedDto } from 'src/app/services/bed.service';
import { RoomService, RoomDto } from 'src/app/services/room.service';
import { HttpErrorResponse } from '@angular/common/http';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-bed-form',
  templateUrl: './bed-form.component.html'
})
export class BedFormComponent implements OnInit {
  form: FormGroup;
  isEditMode = false;
  currentId: number = 0;
  rooms: RoomDto[] = []; 
  isLoading = false;
  
  
  isWizardFlow = false;
  wizardRoomId: number | null = null;
  wizardGuesthouseId: number | null = null; 
  roomName: string = '';
  successMessage: string | null = null;
  bedsInThisRoom: BedDto[] = [];

  constructor(
    private fb: FormBuilder,
    private bedService: BedService,
    private roomService: RoomService, 
    private router: Router,
    private route: ActivatedRoute,
    private zone: NgZone,
    private toastr: ToastrService,
  ) {
    this.form = this.fb.group({
      roomId: [null, Validators.required],
      bedNumber: ['', Validators.required]
    });
  }

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      if (params['roomId']) {
        this.isWizardFlow = true;
        this.wizardRoomId = +params['roomId'];
        this.wizardGuesthouseId = +params['guesthouseId']; 
        this.form.get('roomId')?.setValue(this.wizardRoomId);
        this.form.get('roomId')?.disable();
        
        
        this.roomService.getById(this.wizardRoomId).subscribe(room => {
          this.roomName = room.roomName;
        });
        
     
        this.loadBeds();
      } else {
        
        this.roomService.getAll().subscribe(data => {
          this.rooms = data;
        });
      }
    });


    this.route.params.subscribe(params => {
      if (params['id']) {
        this.isEditMode = true;
        this.currentId = +params['id'];
        this.form.get('roomId')?.disable(); 
        this.bedService.getById(this.currentId).subscribe(data => {
          this.form.patchValue(data);
        });
      }
    });
  }
  
  loadBeds() {
    if (this.wizardRoomId) {
      this.bedService.getAll().subscribe(allBeds => {
        this.bedsInThisRoom = allBeds.filter(b => b.roomId === this.wizardRoomId);
      });
    }
  }

  onSubmit() {
    if (this.form.invalid) return;
    this.isLoading = true;
    this.successMessage = null;

    const formValue = this.form.getRawValue();
    const bedData: BedCreateDto = {
      roomId: formValue.roomId,
      bedNumber: formValue.bedNumber
    };

    if (this.isEditMode) {
  
      this.bedService.update(this.currentId, bedData).subscribe({
        next: () => {
        
          this.router.navigate(['/admin/guesthouse/edit', this.wizardGuesthouseId]);
        },
        error: (err) => {
          this.isLoading = false;
          this.toastr.error('Failed to update bed.', 'Error');
        }
      });
    } else {
      
      this.bedService.create(bedData).subscribe({
        next: (newBed) => {
          this.isLoading = false;
          if (this.isWizardFlow) {
           
            this.toastr.success(`Bed "${newBed.bedNumber}" added! Add another.`, 'Success');
            this.form.get('bedNumber')?.reset(); 
            this.loadBeds(); 
            setTimeout(() => this.successMessage = null, 3000);
          } else {
           
            this.toastr.success('Bed created successfully!');
            this.router.navigate(['/admin/guesthouses']);
          }
        },
        error: (err: HttpErrorResponse) => {
          this.isLoading = false;
          this.toastr.error('Failed to create bed.', 'Error');
        }
      });
    }
  }

  onCancel() {
    
    if (this.wizardGuesthouseId) {
      this.router.navigate(['/admin/guesthouse/edit', this.wizardGuesthouseId]);
    } else {
      this.router.navigate(['/admin/guesthouses']);
    }
  }
}