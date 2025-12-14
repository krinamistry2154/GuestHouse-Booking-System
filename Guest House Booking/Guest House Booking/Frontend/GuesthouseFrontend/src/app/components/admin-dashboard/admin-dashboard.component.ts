import { Component, OnInit } from '@angular/core';
import { AuthService } from 'src/app/services/auth.service';
import { BookingService, BookingDto } from 'src/app/services/booking.service';

import {
  ApexAxisChartSeries,
  ApexChart,
  ApexXAxis,
  ApexYAxis,
  ApexDataLabels,
  ApexTooltip,
  ApexStroke,
  ApexNonAxisChartSeries,
  ApexLegend,
  ApexPlotOptions,
  ApexFill
} from 'ng-apexcharts';

export type ChartOptions = {
  series: ApexAxisChartSeries | ApexNonAxisChartSeries;
  chart: ApexChart;
  xaxis: ApexXAxis;
  yaxis: ApexYAxis;
  stroke: ApexStroke;
  tooltip: ApexTooltip;
  dataLabels: ApexDataLabels;
  plotOptions: ApexPlotOptions;
  labels: string[];
  legend: ApexLegend;
  fill: ApexFill;
  colors: string[];
  states: any;
  grid: any;
};

@Component({
  selector: 'app-admin-dashboard',
  templateUrl: './admin-dashboard.component.html',
})
export class AdminDashboardComponent implements OnInit {
  adminName: string = '';


  pendingBookingCount: number = 0;
  totalBookings: number = 0;
  approvedCount: number = 0;
  rejectedCount: number = 0;


  allBookings: BookingDto[] = [];
  currentChartFilter: 'Day' | 'Week' | 'Month' = 'Day';


  isDataLoaded = false;


  public trendChartOptions: Partial<ChartOptions> | any;
  public statusChartOptions: Partial<ChartOptions> | any;

  constructor(
    private authService: AuthService,
    private bookingService: BookingService
  ) {
    this.initCharts();
  }

  ngOnInit(): void {
    this.authService.user$.subscribe(user => {
      if (user) this.adminName = user.userName;
    });

    this.bookingService.getAllBookings().subscribe(bookings => {
      this.allBookings = bookings;
      this.processStats();
      this.updateChartFilter('Day');


      this.isDataLoaded = true;
    });
  }

  processStats() {
    this.totalBookings = this.allBookings.length;
    this.pendingBookingCount = this.allBookings.filter(b => b.status === 'Pending').length;
    this.approvedCount = this.allBookings.filter(b => b.status === 'Approved').length;
    this.rejectedCount = this.allBookings.filter(b => b.status === 'Rejected').length;

    this.statusChartOptions.series = [
      this.approvedCount,
      this.pendingBookingCount,
      this.rejectedCount
    ];
  }

  updateChartFilter(filter: 'Day' | 'Week' | 'Month') {
    this.currentChartFilter = filter;
    const groupedData: { [key: string]: number } = {};

    this.allBookings.forEach(b => {
      const date = new Date(b.createdDate);
      let key = '';

      if (filter === 'Day') {
        key = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      }
      else if (filter === 'Week') {
        const startOfWeek = new Date(date);
        startOfWeek.setDate(date.getDate() - date.getDay());
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6);
        const startStr = startOfWeek.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        const endStr = endOfWeek.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        key = `${startStr} - ${endStr}`;
      }
      else if (filter === 'Month') {
        key = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      }

      groupedData[key] = (groupedData[key] || 0) + 1;
    });

    const categories = Object.keys(groupedData);
    const data = Object.values(groupedData);

    this.trendChartOptions.series = [{
      name: "Bookings",
      data: data
    }];
    this.trendChartOptions.xaxis = {
      categories: categories
    };
  }

  initCharts() {
    // Detect dark mode
    const isDarkMode = document.documentElement.classList.contains('dark');

    this.trendChartOptions = {
      series: [{ name: "Bookings", data: [] }],
      chart: {
        type: "bar",
        height: 350,
        toolbar: { show: false },
        fontFamily: 'Inter, sans-serif'
      },
      plotOptions: {
        bar: {
          horizontal: false,
          columnWidth: '45%',
          borderRadius: 4
        },
      },
      colors: ['#3B82F6'],
      dataLabels: { enabled: false },
      stroke: { show: true, width: 2, colors: ['transparent'] },
      xaxis: {
        categories: [],
        axisBorder: { show: false },
        axisTicks: { show: false }
      },
      yaxis: {
        forceNiceScale: true,
        decimalsInFloat: 0,
        labels: {
          formatter: function (val: number) {
            return val ? Math.floor(val).toString() : "0";
          }
        }
      },
      grid: {
        show: true,
        borderColor: '#f3f4f6',
        strokeDashArray: 4,
      },
      tooltip: { theme: 'light' },
      states: {
        hover: { filter: { type: 'lighten', value: 0.05 } },
        active: { filter: { type: 'none' } }
      }
    };

    // Pie chart with gradient colors and theme-responsive design
    this.statusChartOptions = {
      series: [0, 0, 0],
      chart: {
        type: "donut",
        height: 400,
        fontFamily: isDarkMode ? 'Poppins, sans-serif' : 'Inter, sans-serif',
        background: 'transparent'
      },
      labels: ["Approved", "Pending", "Rejected"],
      colors: ['#10B981', '#F59E0B', '#EF4444'],
      stroke: {
        width: 0
      },
      fill: {
        type: 'gradient',
        gradient: {
          shade: 'dark',
          type: 'vertical',
          shadeIntensity: 0.5,
          gradientToColors: ['#059669', '#D97706', '#DC2626'],
          inverseColors: false,
          opacityFrom: 1,
          opacityTo: 0.9,
          stops: [0, 100]
        }
      },
      legend: {
        position: 'bottom',
        fontFamily: isDarkMode ? 'Poppins, sans-serif' : 'Inter, sans-serif',
        fontSize: '14px',
        fontWeight: 600,
        labels: {
          colors: isDarkMode ? '#E5E7EB' : '#374151'
        },
        markers: {
          width: 12,
          height: 12,
          radius: 3
        },
        itemMargin: {
          horizontal: 12,
          vertical: 8
        }
      },
      dataLabels: {
        enabled: true,
        style: {
          fontSize: '16px',
          fontFamily: isDarkMode ? 'Poppins, sans-serif' : 'Inter, sans-serif',
          fontWeight: 'bold',
          colors: ['#FFFFFF']
        },
        dropShadow: {
          enabled: true,
          top: 1,
          left: 1,
          blur: 1,
          opacity: 0.45
        }
      },
      plotOptions: {
        pie: {
          donut: {
            size: '65%',
            labels: {
              show: true,
              name: {
                show: true,
                fontSize: '18px',
                fontFamily: isDarkMode ? 'Poppins, sans-serif' : 'Inter, sans-serif',
                fontWeight: 700,
                color: isDarkMode ? '#F3F4F6' : '#1F2937',
                offsetY: -10
              },
              value: {
                show: true,
                fontSize: '32px',
                fontFamily: isDarkMode ? 'Poppins, sans-serif' : 'Inter, sans-serif',
                fontWeight: 900,
                color: isDarkMode ? '#FFFFFF' : '#111827',
                offsetY: 10,
                formatter: function (val: any) {
                  return val;
                }
              },
              total: {
                show: true,
                label: 'Total Bookings',
                fontSize: '16px',
                fontFamily: isDarkMode ? 'Poppins, sans-serif' : 'Inter, sans-serif',
                fontWeight: 600,
                color: isDarkMode ? '#9CA3AF' : '#6B7280',
                formatter: function (w: any) {
                  return w.globals.seriesTotals.reduce((a: any, b: any) => a + b, 0);
                }
              }
            }
          },
          expandOnClick: true
        }
      },
      states: {
        hover: {
          filter: {
            type: 'lighten',
            value: 0.1
          }
        },
        active: {
          filter: {
            type: 'darken',
            value: 0.15
          }
        }
      },
      tooltip: {
        enabled: true,
        theme: isDarkMode ? 'dark' : 'light',
        style: {
          fontSize: '14px',
          fontFamily: isDarkMode ? 'Poppins, sans-serif' : 'Inter, sans-serif'
        },
        y: {
          formatter: function(value: any) {
            return value + ' bookings';
          }
        }
      }
    };
  }
}
