using GuestHouseBooking.Models;

namespace GuestHouseBooking.Repositories.Interfaces
{
    public interface IGuestHouseRepository : IGenericRepository<GuestHouse>
    {
        Task<IEnumerable<GuestHouse>> GetAllActiveAsync();
        Task SoftDeleteAsync(int id, int deletedBy);      
    }
}
