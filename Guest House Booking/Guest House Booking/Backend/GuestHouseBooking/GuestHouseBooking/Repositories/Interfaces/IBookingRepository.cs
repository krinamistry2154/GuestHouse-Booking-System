using GuestHouseBooking.Models;

namespace GuestHouseBooking.Repositories.Interfaces
{
    public interface IBookingRepository : IGenericRepository<Booking>
    {
        Task<IEnumerable<Booking>> GetAllActiveAsync(); 
        Task<IEnumerable<Booking>> GetUserBookingsAsync(int userId);
        Task<Booking?> GetByIdWithDetailsAsync(int id); 

      
        Task<bool> IsBedAvailableAsync(int bedId, DateTime from, DateTime to, int? excludeBookingId = null);

    
        Task<IEnumerable<int>> GetBookedBedIdsAsync(int roomId, DateTime from, DateTime to);
    }
}
