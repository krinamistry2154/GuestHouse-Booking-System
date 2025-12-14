using GuestHouseBooking.Data;
using GuestHouseBooking.DTOs;
using GuestHouseBooking.Models;
using GuestHouseBooking.Repositories.Interfaces;
using GuestHouseBooking.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;


namespace GuestHouseBooking.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class BookingController : ControllerBase
    {
        private readonly IBookingRepository _bookingRepo;
        private readonly IGuestHouseRepository _guestHouseRepo;
        private readonly IRoomRepository _roomRepo;
        private readonly IBedRepository _bedRepo;

        private readonly UserResolverService _userResolver;
        private readonly IEmailService _emailService;
        private readonly IAuditLogService _auditLog;
        private readonly IConfiguration _config;
        private readonly IUserRepository _userRepo;

        public BookingController(
            IBookingRepository bookingRepo,
            IGuestHouseRepository guestHouseRepo,
            IRoomRepository roomRepo,
            IBedRepository bedRepo,
            IUserRepository userRepo,
            UserResolverService userResolver,
            IEmailService emailService,
            IAuditLogService auditLog,
            IConfiguration config)
        {
            _bookingRepo = bookingRepo;
            _guestHouseRepo = guestHouseRepo;
            _roomRepo = roomRepo;
            _bedRepo = bedRepo;
            _userRepo = userRepo;
            _userResolver = userResolver;
            _emailService = emailService;
            _auditLog = auditLog;
            _config = config;
        }


        [HttpGet("guesthouses")]
        public async Task<ActionResult<IEnumerable<GuestHouseDto>>> GetGuesthouseList()
        {

            var guesthouses = await _guestHouseRepo.GetAllActiveAsync();

            return Ok(guesthouses.Select(g => new GuestHouseDto
            {
                GuestHouseId = g.GuestHouseId,
                Name = g.Name,
                Location = g.Location,
                Description = g.Description,
                ImageUrl = g.ImageUrl
            }));
        }

        [HttpGet("rooms-by-guesthouse/{guesthouseId}")]
        public async Task<ActionResult<IEnumerable<RoomDto>>> GetRoomList(int guesthouseId)
        {
            var rooms = await _roomRepo.GetRoomsByGuestHouseAsync(guesthouseId);

            return Ok(rooms.Select(r => new RoomDto
            {
                RoomId = r.RoomId,
                RoomName = r.RoomName,
                GenderAllowed = r.GenderAllowed
            }));
        }

        [HttpGet("available-beds")]
        public async Task<ActionResult<IEnumerable<BedDto>>> GetAvailableBeds(
            [FromQuery] int roomId,
            [FromQuery] DateTime dateFrom,
            [FromQuery] DateTime dateTo)
        {
            var allBeds = await _bedRepo.GetBedsByRoomAsync(roomId);

            var bookedBedIds = await _bookingRepo.GetBookedBedIdsAsync(roomId, dateFrom, dateTo);

            var availableBeds = allBeds.Where(b => !bookedBedIds.Contains(b.BedId));

            return Ok(availableBeds.Select(b => new BedDto
            {
                BedId = b.BedId,
                BedNumber = b.BedNumber,
                RoomId = b.RoomId
            }));
        }


        [HttpPost("create")]
        [Authorize(Roles = "User")] 
        public async Task<IActionResult> CreateBooking([FromBody] BookingCreateDto dto)
        {
            try
            {
                var userId = _userResolver.GetUserId();
                var user = await _userRepo.GetByIdAsync(userId);
                if (user == null) return Unauthorized();

                var isAvailable = await _bookingRepo.IsBedAvailableAsync(dto.BedId, dto.DateFrom, dto.DateTo);

                if (!isAvailable)
                {
                    return Conflict(new { message = "Sorry, this bed was just booked by someone else." });
                }

                var booking = new Booking
                {
                    UserId = userId,
                    GuestHouseId = dto.GuestHouseId,
                    RoomId = dto.RoomId,
                    BedId = dto.BedId,
                    DateFrom = dto.DateFrom,
                    DateTo = dto.DateTo,
                    Status = "Pending",
                    Remarks = string.Empty,
                    CreatedBy = userId,
                    CreatedDate = DateTime.UtcNow
                };

                await _bookingRepo.AddAsync(booking);

                try
                {
                    var adminEmail = _config["AdminEmail"];
                    var gh = await _guestHouseRepo.GetByIdAsync(dto.GuestHouseId);
                    var room = await _roomRepo.GetByIdAsync(dto.RoomId);
                    var bed = await _bedRepo.GetByIdAsync(dto.BedId);

                    if (!string.IsNullOrEmpty(adminEmail) && gh != null && room != null && bed != null)
                    {
                        string emailBody = EmailTemplates.NewBookingNotification(
                            booking.BookingId, user.UserName, gh.Name, room.RoomName, bed.BedNumber, booking.DateFrom, booking.DateTo
                        );
                        await _emailService.SendEmailAsync(adminEmail, "New Booking Request Submitted", emailBody);
                    }
                }
                catch (Exception emailEx)
                {
                    Console.WriteLine($"Email failed: {emailEx.Message}");
                }

                return Ok(new { message = "Booking request submitted. Pending approval." });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error", details = ex.Message });
            }
        }



        [HttpGet("my-bookings")]
        [Authorize(Roles = "User")]
        public async Task<ActionResult<IEnumerable<BookingDto>>> GetMyBookings()
        {
            var userId = _userResolver.GetUserId();
            var bookings = await _bookingRepo.GetUserBookingsAsync(userId);

            return Ok(bookings.Select(b => new BookingDto
            {
                BookingId = b.BookingId,
                UserName = b.User.UserName,
                GuestHouseName = b.GuestHouse.Name,
                RoomName = b.Room.RoomName,
                BedNumber = b.Bed.BedNumber,
                DateFrom = b.DateFrom,
                DateTo = b.DateTo,
                Status = b.Status,
                Remarks = b.Remarks,
                CreatedDate = b.CreatedDate
            }));
        }



        [HttpGet("all")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<IEnumerable<BookingDto>>> GetAllBookings()
        {
            var bookings = await _bookingRepo.GetAllActiveAsync();

            return Ok(bookings.Select(b => new BookingDto
            {
                BookingId = b.BookingId,
                UserName = b.User.UserName,
                GuestHouseName = b.GuestHouse.Name,
                RoomName = b.Room.RoomName,
                BedNumber = b.Bed.BedNumber,
                DateFrom = b.DateFrom,
                DateTo = b.DateTo,
                Status = b.Status,
                Remarks = b.Remarks,
                CreatedDate = b.CreatedDate
            }));
        }

        [HttpPut("approve/{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> ApproveBooking(int id)
        {
            var booking = await _bookingRepo.GetByIdWithDetailsAsync(id);
            if (booking == null) return NotFound();

            // Check Availability (using the .Date fix logic in Repo)
            var isAvailable = await _bookingRepo.IsBedAvailableAsync(booking.BedId, booking.DateFrom, booking.DateTo, booking.BookingId);

            if (!isAvailable)
            {
                // --- AUTO REJECT ---
                booking.Status = "Rejected";
                booking.Remarks = "Auto-rejected due to a conflict with an existing approved booking.";
                booking.ModifiedBy = _userResolver.GetUserId();
                booking.ModifiedDate = DateTime.UtcNow;

                await _bookingRepo.UpdateAsync(booking);

                try
                {
                    // Use Beautiful HTML Template
                    string emailBody = EmailTemplates.BookingStatusUpdate(
                        booking.User.UserName,
                        booking.BookingId,
                        "Rejected",
                        booking.GuestHouse.Name,
                        booking.Room.RoomName,
                        booking.DateFrom,
                        booking.DateTo,
                        booking.Remarks // Pass the auto-reject reason
                    );

                    await _emailService.SendEmailAsync(booking.User.Email, "Booking Rejected", emailBody);
                }
                catch (Exception ex) { Console.WriteLine("Email failed: " + ex.Message); }

                return Conflict(new { message = "Booking auto-rejected due to conflict." });
            }

            // --- APPROVE ---
            booking.Status = "Approved";
            booking.ModifiedBy = _userResolver.GetUserId();
            booking.ModifiedDate = DateTime.UtcNow;

            await _bookingRepo.UpdateAsync(booking);

            try
            {
                // Use Beautiful HTML Template
                string emailBody = EmailTemplates.BookingStatusUpdate(
                    booking.User.UserName,
                    booking.BookingId,
                    "Approved",
                    booking.GuestHouse.Name,
                    booking.Room.RoomName,
                    booking.DateFrom,
                    booking.DateTo
                );

                await _emailService.SendEmailAsync(booking.User.Email, "Booking Approved! 🎉", emailBody);

                // Log email
                // (You would typically use a Repo for EmailLogs too, but direct Context is okay for now if you haven't made one)
                /* _context.EmailNotificationLogs.Add(new EmailNotificationLog { ... });
                await _context.SaveChangesAsync();
                */
            }
            catch (Exception ex) { Console.WriteLine("Email failed: " + ex.Message); }

            await _auditLog.LogAction("Approve Booking", booking.ModifiedBy.Value, $"Booking {booking.BookingId} set to Approved.", "Pending");

            return Ok(new { message = "Booking approved." });
        }

        [HttpPut("reject/{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> RejectBooking(int id, [FromBody] BookingRejectDto dto)
        {
            var booking = await _bookingRepo.GetByIdWithDetailsAsync(id);
            if (booking == null) return NotFound();

            booking.Status = "Rejected";
            booking.Remarks = dto.Remarks;
            booking.ModifiedBy = _userResolver.GetUserId();
            booking.ModifiedDate = DateTime.UtcNow;

            await _bookingRepo.UpdateAsync(booking);

            try
            {
                // Use Beautiful HTML Template
                string emailBody = EmailTemplates.BookingStatusUpdate(
                    booking.User.UserName,
                    booking.BookingId,
                    "Rejected",
                    booking.GuestHouse.Name,
                    booking.Room.RoomName,
                    booking.DateFrom,
                    booking.DateTo,
                    dto.Remarks // Pass the manual reject reason
                );

                await _emailService.SendEmailAsync(booking.User.Email, "Update on your Booking", emailBody);
            }
            catch (Exception ex) { Console.WriteLine("Email failed: " + ex.Message); }

            await _auditLog.LogAction("Reject Booking", booking.ModifiedBy.Value, $"Booking {booking.BookingId} set to Rejected.", "Pending");

            return Ok(new { message = "Booking rejected." });
        }

    }
}
