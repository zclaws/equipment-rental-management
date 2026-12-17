using Microsoft.EntityFrameworkCore;
using server.Data;
using server.Enums;
using server.Models;

namespace server.Services;

public class EquipmentUnitService
{
    private readonly AppDbContext _context;

    public EquipmentUnitService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<List<EquipmentUnit>> CreateUnitsAsync(
        int equipmentId,
        int quantity,
        EquipmentCondition condition,
        DateOnly? purchaseDate,
        decimal? purchasePrice,
        string? notes)
    {
        if (quantity < 0 || quantity > 100)
        {
            throw new ArgumentOutOfRangeException(nameof(quantity));
        }

        if (quantity == 0)
        {
            return new List<EquipmentUnit>();
        }

        var lastUnitNumber = await _context.EquipmentUnits
            .Where(u => u.EquipmentId == equipmentId)
            .MaxAsync(u => (int?)u.UnitNumber) ?? 0;

        var units = new List<EquipmentUnit>();

        var status =
            condition == EquipmentCondition.Poor ||
            condition == EquipmentCondition.Damaged
                ? EquipmentUnitStatus.Maintenance
                : EquipmentUnitStatus.Available;

        var now = DateTime.UtcNow;

        for (int i = 1; i <= quantity; i++)
        {
            var unitNumber = lastUnitNumber + i;

            var unit = new EquipmentUnit
            {
                EquipmentId = equipmentId,
                UnitNumber = unitNumber,

                AssetTag =
                    $"EQ-{equipmentId:D4}-{unitNumber:D3}",

                Condition = condition,
                Status = status,

                PurchaseDate = purchaseDate,
                PurchasePrice = purchasePrice,
                Notes = notes?.Trim(),

                CreatedAt = now,
                UpdatedAt = now
            };

            units.Add(unit);
        }

        _context.EquipmentUnits.AddRange(units);

        await _context.SaveChangesAsync();

        return units;
    }
}