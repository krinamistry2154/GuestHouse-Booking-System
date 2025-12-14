import { Component, OnInit, NgZone } from '@angular/core';
import { GuesthouseService, GuestHouseDto } from 'src/app/services/guesthouse.service';
import { ToastrService } from 'ngx-toastr';
import { environment } from 'src/app/environments/environment';

@Component({
  selector: 'app-guesthouse-list',
  templateUrl: './guesthouse-list.component.html'
})
export class GuesthouseListComponent implements OnInit {
  guesthouses: GuestHouseDto[] = [];
  successMessage: string | null = null;

  constructor(
    private guesthouseService: GuesthouseService,
    private zone: NgZone,
    private toastr: ToastrService,
  ) {}

  ngOnInit(): void {
    this.loadGuesthouses();
  }

  loadGuesthouses() {
    this.guesthouseService.getAll().subscribe(data => {
      this.guesthouses = data;
      console.log('Loaded guesthouses:', this.guesthouses);
      // Log each image URL for debugging
      this.guesthouses.forEach(gh => {
        console.log(`Guesthouse: ${gh.name}, ImageURL: ${gh.imageUrl}, Final URL: ${this.getImageUrl(gh.imageUrl)}`);
      });
    });
  }

  getImageUrl(imageUrl: string): string {
    const defaultImage = 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=400&h=220&fit=crop';

    if (!imageUrl || imageUrl.trim() === '') {
      return defaultImage;
    }

    // Check if it's a Bing image search URL and extract the actual image URL
    if (imageUrl.includes('bing.com/images/search') && imageUrl.includes('mediaurl=')) {
      try {
        const urlParams = new URLSearchParams(imageUrl.split('?')[1]);
        const mediaUrl = urlParams.get('mediaurl');
        if (mediaUrl) {
          const decodedUrl = decodeURIComponent(mediaUrl);
          console.log('Extracted image from Bing URL:', decodedUrl);
          return decodedUrl;
        }
      } catch (e) {
        console.error('Failed to extract image URL from Bing:', e);
        return defaultImage;
      }
    }

    // If it's already a direct image URL
    if (imageUrl.match(/\.(jpeg|jpg|gif|png|webp|svg)(\?.*)?$/i)) {
      return imageUrl;
    }

    // If it's a standard full URL
    if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
      return imageUrl;
    }

    // If it starts with / (relative path)
    if (imageUrl.startsWith('/')) {
      const baseUrl = environment.apiUrl.replace('/api', '');
      return baseUrl + imageUrl;
    }

    // For any other format, try to prepend the base URL
    const baseUrl = environment.apiUrl.replace('/api', '');
    return `${baseUrl}/${imageUrl}`;
  }

  onImageError(event: any) {
    console.error('Image failed to load:', event.target.src);
    event.target.src = 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=400&h=220&fit=crop';
  }

  deleteGuestHouse(id: number) {

    this.guesthouseService.delete(id).subscribe({
      next: () => {
        this.zone.run(() => {

          this.toastr.success('Guesthouse deleted successfully.', 'Deleted');
          this.loadGuesthouses();


          setTimeout(() => {
            this.successMessage = null;
          }, 3000);
        });
      },
      error: (err) => {
       this.toastr.error('Failed to delete guesthouse.', 'Error');
      }
    });
  }
}
