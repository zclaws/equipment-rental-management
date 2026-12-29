using Microsoft.EntityFrameworkCore;
using server.Data;
using server.Models;
using server.Enums;
using server.DTOs;
using server.DTOs.Rentals;
using server.DTOs.Payments;

namespace server.Services;

public class RentalService
{
    private readonly AppDbContext _context;

    private readonly TransactionService _transactionService;

    private readonly RentalAvailabilityService
        _availabilityService;

    private readonly RentalEligibilityService
        _eligibilityService;

    private readonly RentalPricingService
        _pricingService;

    private readonly BusinessDateProvider
        _businessDateProvider;

    private const decimal DefaultLateFeeMultiplier = 1.50m;

    public RentalService(
        AppDbContext context,
        TransactionService transactionService,
        RentalAvailabilityService availabilityService,
        RentalEligibilityService eligibilityService,
        RentalPricingService pricingService,
        BusinessDateProvider businessDateProvider)
    {
        _context = context;

        _transactionService = transactionService;

        _availabilityService = availabilityService;

        _eligibilityService = eligibilityService;

        _pricingService = pricingService;

        _businessDateProvider = businessDateProvider;
    }

    // Generate the display reference for a rental
    private static string GetRentalReference(int rentalId)
    {
        return $"RNT-{rentalId:D6}";
    }

    // Build a query containing the complete rental information
    private IQueryable<Rental> GetRentalQuery(
        bool trackChanges = false)
    {
        IQueryable<Rental> query = _context.Rentals
            .Include(r => r.Customer)

            .Include(r => r.RentalItems)
                .ThenInclude(ri => ri.EquipmentUnit)
                    .ThenInclude(u => u!.Equipment)

            .Include(r => r.RentalItems)
                .ThenInclude(ri => ri.Extensions)

            .Include(r => r.Payments)
                .ThenInclude(p => p.Refunds)

            .AsSplitQuery();

        if (!trackChanges)
        {
            query = query.AsNoTracking();
        }

        return query;
    }

    // Build a query containing rental item information
    private IQueryable<RentalItem> GetRentalItemQuery(
        bool trackChanges = false)
    {
        IQueryable<RentalItem> query = _context.RentalItems

            .Include(ri => ri.Rental)

            .Include(ri => ri.EquipmentUnit)
                .ThenInclude(u => u!.Equipment)

            .Include(ri => ri.Extensions)

            .AsSplitQuery();

        if (!trackChanges)
        {
            query = query.AsNoTracking();
        }

        return query;
    }

    // Retrieve a rental with its required navigation properties
    private async Task<Rental?> FindRentalAsync(
        int rentalId,
        bool trackChanges = false)
    {
        return await GetRentalQuery(trackChanges)
            .FirstOrDefaultAsync(r => r.Id == rentalId);
    }

    // Retrieve a rental item with its required navigation properties
    private async Task<RentalItem?> FindRentalItemAsync(
        int rentalItemId,
        bool trackChanges = false)
    {
        return await GetRentalItemQuery(trackChanges)
            .FirstOrDefaultAsync(
                ri => ri.Id == rentalItemId
            );
    }

    // Determine whether a checked-out item is overdue
    private static bool IsItemOverdue(
        RentalItem item,
        DateOnly today)
    {
        return item.Status == RentalItemStatus.Active &&
               item.DueDate < today;
    }

    // Determine whether an uncollected reservation has expired
    private static bool IsItemExpired(
        RentalItem item,
        DateOnly today)
    {
        return item.Status == RentalItemStatus.Reserved &&
               item.DueDate < today;
    }

    // Determine the user-facing rental item status
    private static string GetItemDisplayStatus(
        RentalItem item,
        DateOnly today)
    {
        return item.Status switch
        {
            RentalItemStatus.Reserved =>
                IsItemExpired(item, today)
                    ? "Expired"
                    : "Reserved",

            RentalItemStatus.Active =>
                IsItemOverdue(item, today)
                    ? "Overdue"
                    : "Borrowed",

            RentalItemStatus.Returned => "Returned",

            RentalItemStatus.Cancelled => "Cancelled",

            _ => throw new InvalidOperationException(
                $"Unsupported rental item status: {item.Status}"
            )
        };
    }

    // Convert a rental item entity into its response DTO
    private RentalItemResponse MapRentalItem(
        RentalItem item,
        DateOnly today)
    {
        ArgumentNullException.ThrowIfNull(item);

        var unit = item.EquipmentUnit
            ?? throw new InvalidOperationException(
                "Rental item equipment unit is missing."
            );

        var equipment = unit.Equipment
            ?? throw new InvalidOperationException(
                "Rental item equipment is missing."
            );

        var cost = _pricingService.CalculateItemCost(
            item,
            today
        );

        return new RentalItemResponse
        {
            // Identification
            Id = item.Id,
            RentalId = item.RentalId,

            // Equipment information
            EquipmentId = equipment.Id,
            EquipmentName = equipment.Name,
            EquipmentUnitId = unit.Id,
            AssetTag = unit.AssetTag,

            EquipmentUnitStatus = unit.Status,
            EquipmentUnitCondition = unit.Condition,
            IsEquipmentActive = equipment.IsActive,

            // Rental status
            Status = item.Status,
            DisplayStatus = GetItemDisplayStatus(item, today),
            IsOverdue = IsItemOverdue(item, today),
            IsExpired = IsItemExpired(item, today),

            // Rental dates
            StartDate = item.StartDate,
            DueDate = item.DueDate,
            CheckoutDate = item.CheckoutDate,
            ReturnDate = item.ReturnDate,

            // Checkout inspection
            CheckoutCondition = item.CheckoutCondition,
            CheckoutNotes = item.CheckoutNotes,

            // Return inspection
            ReturnCondition = item.ReturnCondition,
            ReturnNotes = item.ReturnNotes,

            MaintenanceRequiredOnReturn =
                item.MaintenanceRequiredOnReturn,

            // Pricing information
            DailyPrice = item.DailyPrice,
            LateFeeMultiplier = item.LateFeeMultiplier,
            DamageFee = item.DamageFee,
            DamageFeeReason = item.DamageFeeReason,

            FinalBaseCost = item.FinalBaseCost,
            FinalLateFee = item.FinalLateFee,

            Cost = cost,

            // Cancellation information
            CancelledAt = item.CancelledAt,
            CancellationReason = item.CancellationReason,
            CancellationNotes = item.CancellationNotes,

            // Extension information
            ExtensionCount = item.Extensions.Count,

            // Record timestamps
            CreatedAt = item.CreatedAt,
            UpdatedAt = item.UpdatedAt
        };
    }

    // Convert an extension record into its response DTO
    private static RentalItemExtensionResponse
        MapRentalItemExtension(RentalItemExtension extension)
    {
        ArgumentNullException.ThrowIfNull(extension);

        return new RentalItemExtensionResponse
        {
            Id = extension.Id,
            RentalItemId = extension.RentalItemId,

            PreviousDueDate = extension.PreviousDueDate,
            NewDueDate = extension.NewDueDate,
            ExtensionDate = extension.ExtensionDate,

            OverdueDaysBeforeExtension =
                extension.OverdueDaysBeforeExtension,

            LateSurcharge = extension.LateSurcharge,
            Reason = extension.Reason,
            ExtendedAt = extension.ExtendedAt
        };
    }

    // Convert a refund entity into its response DTO
    private static RentalRefundResponse MapRentalRefund(
        RentalRefund refund)
    {
        ArgumentNullException.ThrowIfNull(refund);

        return new RentalRefundResponse
        {
            Id = refund.Id,
            RentalPaymentId = refund.RentalPaymentId,

            Amount = refund.Amount,
            Method = refund.Method,
            Reason = refund.Reason,

            RefundedAt = refund.RefundedAt,
            CreatedAt = refund.CreatedAt
        };
    }

    // Convert a payment entity and its refunds into a response DTO
    private RentalPaymentResponse MapRentalPayment(
        RentalPayment payment)
    {
        ArgumentNullException.ThrowIfNull(payment);

        var totalRefunded = payment.Refunds
            .Sum(refund => refund.Amount);

        var remainingRefundableAmount =
            _pricingService.CalculateNetPayments(
                payment.Amount,
                totalRefunded
            );

        return new RentalPaymentResponse
        {
            Id = payment.Id,
            RentalId = payment.RentalId,

            Amount = payment.Amount,
            Method = payment.Method,
            Notes = payment.Notes,

            PaidAt = payment.PaidAt,
            CreatedAt = payment.CreatedAt,

            TotalRefunded = totalRefunded,

            RemainingRefundableAmount =
                remainingRefundableAmount,

            Refunds = payment.Refunds
                .OrderByDescending(r => r.RefundedAt)
                .ThenByDescending(r => r.Id)
                .Select(MapRentalRefund)
                .ToList()
        };
    }

    // Populate the common rental response properties
    private void PopulateRentalListResponse(
        RentalListResponse response,
        Rental rental,
        RentalFinancialSummaryResponse financialSummary,
        DateOnly today)
    {
        ArgumentNullException.ThrowIfNull(response);
        ArgumentNullException.ThrowIfNull(rental);
        ArgumentNullException.ThrowIfNull(financialSummary);

        var customer = rental.Customer
            ?? throw new InvalidOperationException(
                "Rental customer information is missing."
            );

        // Rental identification
        response.Id = rental.Id;

        response.RentalReference =
            GetRentalReference(rental.Id);

        // Customer information
        response.CustomerId = rental.CustomerId;

        response.CustomerName =
            $"{customer.FirstName} {customer.LastName}";

        response.IsCustomerActive = customer.IsActive;

        // Rental status
        response.Status = rental.Status;

        // Item counts
        response.TotalItems = rental.RentalItems.Count;

        response.ReservedItems = rental.RentalItems.Count(
            item =>
                item.Status == RentalItemStatus.Reserved &&
                !IsItemExpired(item, today)
        );

        response.ExpiredItems = rental.RentalItems.Count(
            item => IsItemExpired(item, today)
        );

        response.BorrowedItems = rental.RentalItems.Count(
            item =>
                item.Status == RentalItemStatus.Active &&
                !IsItemOverdue(item, today)
        );

        response.OverdueItems = rental.RentalItems.Count(
            item => IsItemOverdue(item, today)
        );

        response.ReturnedItems = rental.RentalItems.Count(
            item => item.Status == RentalItemStatus.Returned
        );

        response.CancelledItems = rental.RentalItems.Count(
            item => item.Status == RentalItemStatus.Cancelled
        );

        // Financial information
        response.TotalCost = financialSummary.TotalCost;

        response.NetPayments = financialSummary.NetPayments;

        response.OutstandingBalance =
            financialSummary.OutstandingBalance;

        response.RefundDue = financialSummary.RefundDue;

        response.PaymentStatus =
            financialSummary.PaymentStatus;

        // Record timestamps
        response.CreatedAt = rental.CreatedAt;
        response.UpdatedAt = rental.UpdatedAt;
        response.CompletedAt = rental.CompletedAt;
        response.CancelledAt = rental.CancelledAt;
    }

    // Convert a rental entity into its list response
    private RentalListResponse MapRentalList(
        Rental rental,
        DateOnly today)
    {
        var financialSummary =
            _pricingService.CalculateFinancialSummary(
                rental,
                today
            );

        var response = new RentalListResponse();

        PopulateRentalListResponse(
            response,
            rental,
            financialSummary,
            today
        );

        return response;
    }

    // Determine the display order of rental items
    private static int GetItemDisplayPriority(
        RentalItem item,
        DateOnly today)
    {
        return GetItemDisplayStatus(item, today) switch
        {
            "Overdue" => 0,
            "Expired" => 1,
            "Borrowed" => 2,
            "Reserved" => 3,
            "Returned" => 4,
            "Cancelled" => 5,

            _ => throw new InvalidOperationException(
                "Unsupported rental item display status."
            )
        };
    }

    // Convert a complete rental entity into its details response
    private async Task<RentalDetailsResponse>
        MapRentalDetailsAsync(
            Rental rental,
            DateOnly today)
    {
        ArgumentNullException.ThrowIfNull(rental);

        var customer = rental.Customer
            ?? throw new InvalidOperationException(
                "Rental customer information is missing."
            );

        var financialSummary =
            _pricingService.CalculateFinancialSummary(
                rental,
                today
            );

        var eligibility =
            await _eligibilityService.GetEligibilityAsync(
                rental.CustomerId,
                today
            );

        if (eligibility == null)
        {
            throw new InvalidOperationException(
                "Rental customer eligibility information " +
                "could not be retrieved."
            );
        }

        var response = new RentalDetailsResponse
        {
            // Additional customer information
            CustomerEmail = customer.Email,
            CustomerPhone = customer.Phone,

            // Rental notes
            Notes = rental.Notes,

            // Rental items
            RentalItems = rental.RentalItems
                .OrderBy(item =>
                    GetItemDisplayPriority(item, today)
                )
                .ThenBy(item => item.DueDate)
                .ThenBy(item => item.Id)
                .Select(item =>
                    MapRentalItem(item, today)
                )
                .ToList(),

            // Complete financial summary
            FinancialSummary = financialSummary,

            // Payment and refund history
            Payments = rental.Payments
                .OrderByDescending(p => p.PaidAt)
                .ThenByDescending(p => p.Id)
                .Select(MapRentalPayment)
                .ToList(),

            // Customer eligibility
            Eligibility = eligibility
        };

        PopulateRentalListResponse(
            response,
            rental,
            financialSummary,
            today
        );

        return response;
    }

    // Build a response for a completed rental operation
    private RentalOperationResponse MapRentalOperation(
        Rental rental,
        IEnumerable<RentalItem> affectedItems,
        string message,
        DateOnly today,
        IEnumerable<string>? warnings = null)
    {
        ArgumentNullException.ThrowIfNull(rental);
        ArgumentNullException.ThrowIfNull(affectedItems);

        var affectedItemResponses = affectedItems
            .OrderBy(item => item.Id)
            .Select(item => MapRentalItem(item, today))
            .ToList();

        var financialSummary =
            _pricingService.CalculateFinancialSummary(
                rental,
                today
            );

        return new RentalOperationResponse
        {
            RentalId = rental.Id,

            RentalReference =
                GetRentalReference(rental.Id),

            Message = message,

            Status = rental.Status,

            AffectedItemCount =
                affectedItemResponses.Count,

            OutstandingItemCount =
                rental.RentalItems.Count(item =>
                    item.Status == RentalItemStatus.Reserved ||
                    item.Status == RentalItemStatus.Active
                ),

            AffectedItems = affectedItemResponses,

            FinancialSummary = financialSummary,

            Warnings = warnings?.ToList()
                ?? new List<string>()
        };
    }

    // Retrieve the complete details of a rental
    public async Task<RentalServiceResult<RentalDetailsResponse>>
        GetRentalDetailsAsync(int rentalId)
    {
        if (rentalId <= 0)
        {
            return RentalServiceResult<RentalDetailsResponse>
                .InvalidRequest(
                    "Rental ID must be greater than zero."
                );
        }

        return await _transactionService.ExecuteAsync<
            RentalServiceResult<RentalDetailsResponse>>(
            async () =>
            {
                var today = _businessDateProvider.GetToday();

                var rental = await FindRentalAsync(rentalId);

                if (rental == null)
                {
                    return RentalServiceResult<RentalDetailsResponse>
                        .NotFound("Rental does not exist.");
                }

                var response = await MapRentalDetailsAsync(
                    rental,
                    today
                );

                return RentalServiceResult<RentalDetailsResponse>
                    .Success(response);
            }
        );
    }

    // Retrieve the financial summary of a rental
    public async Task<
        RentalServiceResult<RentalFinancialSummaryResponse>>
        GetRentalFinancialSummaryAsync(int rentalId)
    {
        if (rentalId <= 0)
        {
            return RentalServiceResult<
                RentalFinancialSummaryResponse>
                .InvalidRequest(
                    "Rental ID must be greater than zero."
                );
        }

        return await _transactionService.ExecuteAsync<
            RentalServiceResult<RentalFinancialSummaryResponse>>(
            async () =>
            {
                var today = _businessDateProvider.GetToday();

                var rental = await FindRentalAsync(rentalId);

                if (rental == null)
                {
                    return RentalServiceResult<
                        RentalFinancialSummaryResponse>
                        .NotFound("Rental does not exist.");
                }

                var financialSummary =
                    _pricingService.CalculateFinancialSummary(
                        rental,
                        today
                    );

                return RentalServiceResult<
                    RentalFinancialSummaryResponse>
                    .Success(financialSummary);
            }
        );
    }

    // Validate the structure and internal conflicts of a reservation batch
    private RentalValidationResult ValidateReservationBatch(
        List<RentalItemCreateRequest>? items,
        DateOnly today)
    {
        if (items == null || items.Count == 0)
        {
            return RentalValidationResult.InvalidRequest(
                "At least one rental item is required."
            );
        }

        foreach (var item in items)
        {
            if (item == null)
            {
                return RentalValidationResult.InvalidRequest(
                    "Rental items cannot be null."
                );
            }

            if (item.EquipmentUnitId <= 0)
            {
                return RentalValidationResult.InvalidRequest(
                    "Equipment unit ID must be greater than zero."
                );
            }

            if (item.StartDate == null ||
                item.DueDate == null)
            {
                return RentalValidationResult.InvalidRequest(
                    "Start date and due date are required."
                );
            }

            var dateValidation =
                _availabilityService.ValidateReservationDates(
                    item.StartDate.Value,
                    item.DueDate.Value,
                    today
                );

            if (!dateValidation.IsValid)
            {
                return dateValidation;
            }
        }

        // Check overlapping dates within the submitted batch
        var groupedItems = items.GroupBy(
            item => item.EquipmentUnitId
        );

        foreach (var group in groupedItems)
        {
            var orderedItems = group
                .OrderBy(item => item.StartDate!.Value)
                .ThenBy(item => item.DueDate!.Value)
                .ToList();

            for (int i = 1; i < orderedItems.Count; i++)
            {
                var previous = orderedItems[i - 1];
                var current = orderedItems[i];

                if (current.StartDate!.Value <=
                    previous.DueDate!.Value)
                {
                    return RentalValidationResult.Conflict(
                        $"Equipment unit #{group.Key} has " +
                        "overlapping reservations within " +
                        "the submitted request."
                    );
                }
            }
        }

        return RentalValidationResult.Success();
    }

    // Validate and prepare rental items without saving them
    private async Task<RentalServiceResult<List<RentalItem>>>
        PrepareRentalItemsAsync(
            List<RentalItemCreateRequest> items,
            DateOnly today,
            DateTime utcNow)
    {
        var batchValidation = ValidateReservationBatch(
            items,
            today
        );

        if (!batchValidation.IsValid)
        {
            return RentalServiceResult<List<RentalItem>>
                .Failure(batchValidation);
        }

        var unitIds = items
            .Select(item => item.EquipmentUnitId)
            .Distinct()
            .ToList();

        var units = await _context.EquipmentUnits
            .Include(unit => unit.Equipment)
            .Where(unit => unitIds.Contains(unit.Id))
            .ToDictionaryAsync(unit => unit.Id);

        var preparedItems = new List<RentalItem>();

        foreach (var requestItem in items)
        {
            if (!units.TryGetValue(
                requestItem.EquipmentUnitId,
                out var unit))
            {
                return RentalServiceResult<List<RentalItem>>
                    .NotFound(
                        $"Equipment unit " +
                        $"#{requestItem.EquipmentUnitId} " +
                        "does not exist."
                    );
            }

            var startDate = requestItem.StartDate!.Value;
            var dueDate = requestItem.DueDate!.Value;

            var availabilityValidation =
                await _availabilityService
                    .ValidateReservationAsync(
                        unit.Id,
                        startDate,
                        dueDate,
                        today
                    );

            if (!availabilityValidation.IsValid)
            {
                return RentalServiceResult<List<RentalItem>>
                    .Failure(availabilityValidation);
            }

            var equipment = unit.Equipment
                ?? throw new InvalidOperationException(
                    "Equipment information is missing."
                );

            var dailyPrice = equipment.DailyPrice;

            if (dailyPrice < 0 ||
                !_pricingService.HasValidMoneyPrecision(
                    dailyPrice
                ))
            {
                return RentalServiceResult<List<RentalItem>>
                    .Conflict(
                        $"Equipment unit {unit.AssetTag} " +
                        "has an invalid daily rental price."
                    );
            }

            var rentalItem = new RentalItem
            {
                EquipmentUnitId = unit.Id,
                EquipmentUnit = unit,

                StartDate = startDate,
                DueDate = dueDate,

                Status = RentalItemStatus.Reserved,

                DailyPrice = dailyPrice,
                LateFeeMultiplier = DefaultLateFeeMultiplier,

                CreatedAt = utcNow,
                UpdatedAt = utcNow
            };

            preparedItems.Add(rentalItem);
        }

        return RentalServiceResult<List<RentalItem>>
            .Success(preparedItems);
    }

    // Create a rental and all requested items atomically
    public async Task<
        RentalServiceResult<RentalOperationResponse>>
        CreateRentalAsync(RentalCreateRequest request)
    {
        if (request == null)
        {
            return RentalServiceResult<RentalOperationResponse>
                .InvalidRequest(
                    "Rental request is required."
                );
        }

        if (request.CustomerId <= 0)
        {
            return RentalServiceResult<RentalOperationResponse>
                .InvalidRequest(
                    "Customer ID must be greater than zero."
                );
        }

        if (request.Notes?.Length > 2000)
        {
            return RentalServiceResult<RentalOperationResponse>
                .InvalidRequest(
                    "Rental notes cannot exceed 2000 characters."
                );
        }

        return await _transactionService.ExecuteAsync<
            RentalServiceResult<RentalOperationResponse>>(
            async () =>
            {
                // Capture a consistent timestamp and business date
                var utcNow =
                _businessDateProvider.GetUtcNow();

                var today =
                _businessDateProvider.GetBusinessDate(
                    new DateTimeOffset(utcNow)
                );

                // Validate customer eligibility
                var eligibilityValidation =
                await _eligibilityService
                    .ValidateOperationAsync(
                        request.CustomerId,
                        RentalOperation.CreateRental,
                        today
                    );

                if (!eligibilityValidation.IsValid)
                {
                    return RentalServiceResult<
                    RentalOperationResponse>
                    .Failure(eligibilityValidation);
                }

                // Prepare and validate all requested items
                var preparedItemsResult =
                await PrepareRentalItemsAsync(
                    request.Items,
                    today,
                    utcNow
                );

                if (!preparedItemsResult.IsSuccess)
                {
                    return preparedItemsResult
                    .ConvertFailure<RentalOperationResponse>();
                }

                var preparedItems = preparedItemsResult.Data!;

                // Create the parent rental
                var rental = new Rental
                {
                    CustomerId = request.CustomerId,

                    Status = RentalStatus.Active,

                    Notes = string.IsNullOrWhiteSpace(
                    request.Notes
                )
                    ? null
                    : request.Notes.Trim(),

                    CreatedAt = utcNow,
                    UpdatedAt = utcNow
                };

                // Attach all prepared items to the rental
                foreach (var item in preparedItems)
                {
                    item.Rental = rental;
                    rental.RentalItems.Add(item);
                }

                // Persist the parent and its items together
                _context.Rentals.Add(rental);

                await _context.SaveChangesAsync();

                // Construct the response before committing
                var response = MapRentalOperation(
                rental,
                preparedItems,
                "Rental created successfully.",
                today
            );

                return RentalServiceResult<
                RentalOperationResponse>
                .Success(response);
            }
        );
    }

    // Add multiple items to an existing active rental atomically
    public async Task<
        RentalServiceResult<RentalOperationResponse>>
        AddRentalItemsAsync(RentalItemsAddRequest request)
    {
        if (request == null)
        {
            return RentalServiceResult<RentalOperationResponse>
                .InvalidRequest(
                    "Rental item request is required."
                );
        }

        if (request.RentalId <= 0)
        {
            return RentalServiceResult<RentalOperationResponse>
                .InvalidRequest(
                    "Rental ID must be greater than zero."
                );
        }

        return await _transactionService.ExecuteAsync<
            RentalServiceResult<RentalOperationResponse>>(
            async () =>
            {
                // Capture a consistent timestamp and business date
                var utcNow =
                _businessDateProvider.GetUtcNow();

                var today =
                _businessDateProvider.GetBusinessDate(
                    new DateTimeOffset(utcNow)
                );

                // Retrieve the existing rental
                var rental = await FindRentalAsync(
                request.RentalId,
                trackChanges: true
            );

                if (rental == null)
                {
                    return RentalServiceResult<
                    RentalOperationResponse>
                    .NotFound(
                        "Rental does not exist."
                    );
                }

                // Only active rentals can receive new items
                if (rental.Status != RentalStatus.Active)
                {
                    return RentalServiceResult<
                    RentalOperationResponse>
                    .Conflict(
                        "Items can only be added " +
                        "to an active rental."
                    );
                }

                // Validate customer eligibility
                var eligibilityValidation =
                await _eligibilityService
                    .ValidateOperationAsync(
                        rental.CustomerId,
                        RentalOperation.AddItems,
                        today
                    );

                if (!eligibilityValidation.IsValid)
                {
                    return RentalServiceResult<
                    RentalOperationResponse>
                    .Failure(eligibilityValidation);
                }

                // Prepare and validate all requested items
                var preparedItemsResult =
                await PrepareRentalItemsAsync(
                    request.Items,
                    today,
                    utcNow
                );

                if (!preparedItemsResult.IsSuccess)
                {
                    return preparedItemsResult
                    .ConvertFailure<
                        RentalOperationResponse>();
                }

                var preparedItems =
                preparedItemsResult.Data!;

                // Attach new items to the existing rental
                foreach (var item in preparedItems)
                {
                    item.RentalId = rental.Id;
                    item.Rental = rental;

                    rental.RentalItems.Add(item);
                }

                // Register the new entities
                _context.RentalItems.AddRange(
                preparedItems
            );

                // Update the parent rental timestamp
                rental.UpdatedAt = utcNow;

                // Persist all changes together
                await _context.SaveChangesAsync();

                // Construct the operation response
                var response = MapRentalOperation(
                rental,
                preparedItems,
                "Rental items added successfully.",
                today
            );

                return RentalServiceResult<
                RentalOperationResponse>
                .Success(response);
            }
        );
    }

    // Validate rental listing query parameters
    private static RentalValidationResult ValidateRentalQuery(
        RentalQuery query)
    {
        if (query.Page < 1)
        {
            return RentalValidationResult.InvalidRequest(
                "Page must be greater than zero."
            );
        }

        if (query.PageSize < 1 || query.PageSize > 100)
        {
            return RentalValidationResult.InvalidRequest(
                "Page size must be between 1 and 100."
            );
        }

        var status = query.Status?
            .Trim().ToLowerInvariant() ?? "";

        var activity = query.RentalActivity?
            .Trim().ToLowerInvariant() ?? "";

        var paymentStatus = query.PaymentStatus?
            .Trim().ToLowerInvariant() ?? "";

        var sortBy = query.SortBy?
            .Trim().ToLowerInvariant() ?? "";

        if (status is not (
            "all" or
            "active" or
            "completed" or
            "cancelled"))
        {
            return RentalValidationResult.InvalidRequest(
                "Invalid rental status filter."
            );
        }

        if (activity is not (
            "all" or
            "reserved" or
            "borrowing" or
            "overdue" or
            "expired"))
        {
            return RentalValidationResult.InvalidRequest(
                "Invalid rental activity filter."
            );
        }

        if (paymentStatus is not (
            "all" or
            "notrequired" or
            "unpaid" or
            "partiallypaid" or
            "paid" or
            "overpaid"))
        {
            return RentalValidationResult.InvalidRequest(
                "Invalid payment status filter."
            );
        }

        if (sortBy is not (
            "rentalreference" or
            "customername" or
            "status" or
            "rentalactivity" or
            "totalitems" or
            "totalcost" or
            "netpayments" or
            "outstandingbalance" or
            "refunddue" or
            "paymentstatus" or
            "createdat" or
            "updatedat"))
        {
            return RentalValidationResult.InvalidRequest(
                "Invalid rental sorting field."
            );
        }

        return RentalValidationResult.Success();
    }

    // Apply rental reference and customer name search
    private IQueryable<Rental> ApplyRentalSearch(
        IQueryable<Rental> rentals,
        string? search)
    {
        if (string.IsNullOrWhiteSpace(search))
        {
            return rentals;
        }

        var searchTerm = search.Trim();

        // Escape PostgreSQL LIKE wildcard characters
        var escapedSearch = searchTerm
            .Replace("\\", "\\\\")
            .Replace("%", "\\%")
            .Replace("_", "\\_");

        var pattern = $"%{escapedSearch}%";

        // Support exact rental ID and formatted reference searches
        var referenceTerm = searchTerm;

        if (referenceTerm.StartsWith(
            "RNT-",
            StringComparison.OrdinalIgnoreCase))
        {
            referenceTerm = referenceTerm[4..];
        }

        var hasRentalId = int.TryParse(
            referenceTerm,
            out var rentalId
        ) && rentalId > 0;

        return rentals.Where(r =>
            EF.Functions.ILike(
                r.Customer!.FirstName,
                pattern,
                "\\"
            ) ||

            EF.Functions.ILike(
                r.Customer!.LastName,
                pattern,
                "\\"
            ) ||

            EF.Functions.ILike(
                r.Customer!.FirstName + " " +
                r.Customer.LastName,
                pattern,
                "\\"
            ) ||

            (hasRentalId && r.Id == rentalId)
        );
    }

    // Filter rentals by their stored parent status
    private static IQueryable<Rental>
        ApplyRentalStatusFilter(
            IQueryable<Rental> rentals,
            string status)
    {
        return status.Trim().ToLowerInvariant() switch
        {
            "active" => rentals.Where(r =>
                r.Status == RentalStatus.Active
            ),

            "completed" => rentals.Where(r =>
                r.Status == RentalStatus.Completed
            ),

            "cancelled" => rentals.Where(r =>
                r.Status == RentalStatus.Cancelled
            ),

            _ => rentals
        };
    }

    // Filter rentals by their current item activity
    private static IQueryable<Rental>
        ApplyRentalActivityFilter(
            IQueryable<Rental> rentals,
            string activity,
            DateOnly today)
    {
        return activity.Trim().ToLowerInvariant() switch
        {
            "reserved" => rentals.Where(r =>
                r.RentalItems.Any(item =>
                    item.Status == RentalItemStatus.Reserved &&
                    item.DueDate >= today
                )
            ),

            "borrowing" => rentals.Where(r =>
                r.RentalItems.Any(item =>
                    item.Status == RentalItemStatus.Active &&
                    item.DueDate >= today
                )
            ),

            "overdue" => rentals.Where(r =>
                r.RentalItems.Any(item =>
                    item.Status == RentalItemStatus.Active &&
                    item.DueDate < today
                )
            ),

            "expired" => rentals.Where(r =>
                r.RentalItems.Any(item =>
                    item.Status == RentalItemStatus.Reserved &&
                    item.DueDate < today
                )
            ),

            _ => rentals
        };
    }

    // Filter rentals by their calculated payment status
    private static IEnumerable<RentalListResponse>
        ApplyRentalPaymentStatusFilter(
            IEnumerable<RentalListResponse> rentals,
            string paymentStatus)
    {
        return paymentStatus.Trim().ToLowerInvariant() switch
        {
            "notrequired" => rentals.Where(r =>
                r.PaymentStatus ==
                    RentalPaymentStatus.NotRequired
            ),

            "unpaid" => rentals.Where(r =>
                r.PaymentStatus ==
                    RentalPaymentStatus.Unpaid
            ),

            "partiallypaid" => rentals.Where(r =>
                r.PaymentStatus ==
                    RentalPaymentStatus.PartiallyPaid
            ),

            "paid" => rentals.Where(r =>
                r.PaymentStatus ==
                    RentalPaymentStatus.Paid
            ),

            "overpaid" => rentals.Where(r =>
                r.PaymentStatus ==
                    RentalPaymentStatus.Overpaid
            ),

            _ => rentals
        };
    }

    // Determine rental activity sorting priority
    private static int GetRentalActivityPriority(
        RentalListResponse rental)
    {
        if (rental.Status != RentalStatus.Active)
        {
            return 0;
        }

        if (rental.OverdueItems > 0)
        {
            return 4;
        }

        if (rental.ExpiredItems > 0)
        {
            return 3;
        }

        if (rental.BorrowedItems > 0)
        {
            return 2;
        }

        if (rental.ReservedItems > 0)
        {
            return 1;
        }

        return 0;
    }

    // Sort mapped rental list responses
    private static IOrderedEnumerable<RentalListResponse>
        ApplyRentalSorting(
            IEnumerable<RentalListResponse> rentals,
            string sortBy,
            bool descending)
    {
        var field = sortBy.Trim().ToLowerInvariant();

        IOrderedEnumerable<RentalListResponse> ordered =
            field switch
            {
                "rentalreference" => descending
                ? rentals.OrderByDescending(r => r.Id)
                : rentals.OrderBy(r => r.Id),

                "customername" => descending
                ? rentals.OrderByDescending(
                    r => r.CustomerName,
                    StringComparer.OrdinalIgnoreCase
                )
                : rentals.OrderBy(
                    r => r.CustomerName,
                    StringComparer.OrdinalIgnoreCase
                ),

                "status" => descending
                ? rentals.OrderByDescending(r => r.Status)
                : rentals.OrderBy(r => r.Status),

                "rentalactivity" => descending
                ? rentals.OrderByDescending(
                    r => GetRentalActivityPriority(r)
                )
                : rentals.OrderBy(
                    r => GetRentalActivityPriority(r)
                ),

                "totalitems" => descending
                ? rentals.OrderByDescending(r => r.TotalItems)
                : rentals.OrderBy(r => r.TotalItems),

                "totalcost" => descending
                ? rentals.OrderByDescending(r => r.TotalCost)
                : rentals.OrderBy(r => r.TotalCost),

                "netpayments" => descending
                ? rentals.OrderByDescending(r => r.NetPayments)
                : rentals.OrderBy(r => r.NetPayments),

                "outstandingbalance" => descending
                ? rentals.OrderByDescending(
                    r => r.OutstandingBalance
                )
                : rentals.OrderBy(
                    r => r.OutstandingBalance
                ),

                "refunddue" => descending
                ? rentals.OrderByDescending(r => r.RefundDue)
                : rentals.OrderBy(r => r.RefundDue),

                "paymentstatus" => descending
                ? rentals.OrderByDescending(
                    r => r.PaymentStatus
                )
                : rentals.OrderBy(
                    r => r.PaymentStatus
                ),

                "updatedat" => descending
                ? rentals.OrderByDescending(r => r.UpdatedAt)
                : rentals.OrderBy(r => r.UpdatedAt),

                _ => descending
                ? rentals.OrderByDescending(r => r.CreatedAt)
                : rentals.OrderBy(r => r.CreatedAt)
            };



        // Ensure deterministic ordering for equal values
        return ordered.ThenByDescending(r => r.Id);
    }

    // Retrieve a filtered, sorted and paginated rental list
    public async Task<
        RentalServiceResult<
            PaginatedResponse<RentalListResponse>>>
        GetRentalsAsync(RentalQuery query)
    {
        if (query == null)
        {
            return RentalServiceResult<
                PaginatedResponse<RentalListResponse>>
                .InvalidRequest(
                    "Rental query is required."
                );
        }

        var validation = ValidateRentalQuery(query);

        if (!validation.IsValid)
        {
            return RentalServiceResult<
                PaginatedResponse<RentalListResponse>>
                .Failure(validation);
        }

        return await _transactionService.ExecuteAsync<
            RentalServiceResult<
                PaginatedResponse<RentalListResponse>>>(
            async () =>
            {
                var today =
                _businessDateProvider.GetToday();

                // Build the rental query
                var rentalsQuery = GetRentalQuery();

                // Apply database-level search
                rentalsQuery = ApplyRentalSearch(
                rentalsQuery,
                query.Search
            );

                // Apply database-level status filter
                rentalsQuery = ApplyRentalStatusFilter(
                rentalsQuery,
                query.Status
            );

                // Apply database-level activity filter
                rentalsQuery = ApplyRentalActivityFilter(
                rentalsQuery,
                query.RentalActivity,
                today
            );

                // Retrieve matching rental entities
                var rentals = await rentalsQuery
                .ToListAsync();

                // Calculate rental responses and financial summaries
                var rentalResponses = rentals
                .Select(rental =>
                    MapRentalList(rental, today)
                )
                .ToList();

                // Apply calculated payment status filter
                var filteredRentals =
                ApplyRentalPaymentStatusFilter(
                    rentalResponses,
                    query.PaymentStatus
                )
                .ToList();

                // Apply sorting
                var sortedRentals = ApplyRentalSorting(
                filteredRentals,
                query.SortBy,
                query.SortDescending
            );

                // Calculate pagination
                var totalCount = filteredRentals.Count;

                var totalPages = (int)Math.Ceiling(
                totalCount / (double)query.PageSize
            );

                var page = Math.Min(
                query.Page,
                Math.Max(1, totalPages)
            );

                // Retrieve the requested page
                var items = sortedRentals
                .Skip((page - 1) * query.PageSize)
                .Take(query.PageSize)
                .ToList();

                var response =
              new PaginatedResponse<RentalListResponse>
              {
                  Items = items,
                  TotalCount = totalCount,
                  Page = page,
                  PageSize = query.PageSize
              };

                return RentalServiceResult<
                PaginatedResponse<RentalListResponse>>
                .Success(response);
            }
        );
    }

    // Retrieve global rental statistics
    public async Task<RentalStatisticsResponse>
        GetRentalStatisticsAsync()
    {
        return await _transactionService.ExecuteAsync<
            RentalStatisticsResponse>(
            async () =>
            {
                var today =
                _businessDateProvider.GetToday();

                var activeRentals =
                await _context.Rentals
                    .CountAsync(r =>
                        r.Status == RentalStatus.Active
                    );

                var reservedItems =
                await _context.RentalItems
                    .CountAsync(item =>
                        item.Status ==
                            RentalItemStatus.Reserved &&
                        item.DueDate >= today
                    );

                var borrowedItems =
                await _context.RentalItems
                    .CountAsync(item =>
                        item.Status ==
                            RentalItemStatus.Active &&
                        item.DueDate >= today
                    );

                var overdueItems =
                await _context.RentalItems
                    .CountAsync(item =>
                        item.Status ==
                            RentalItemStatus.Active &&
                        item.DueDate < today
                    );

                return new RentalStatisticsResponse
                {
                    ActiveRentals = activeRentals,
                    ReservedItems = reservedItems,
                    BorrowedItems = borrowedItems,
                    OverdueItems = overdueItems
                };
            }
        );
    }

    // Retrieve all rental items
    public async Task<List<RentalItemResponse>>
        GetRentalItemsAsync()
    {
        return await _transactionService.ExecuteAsync<
            List<RentalItemResponse>>(
            async () =>
            {
                var today =
                _businessDateProvider.GetToday();

                var items = await GetRentalItemQuery()
                .ToListAsync();

                return items
                .OrderBy(item =>
                    GetItemDisplayPriority(item, today)
                )
                .ThenBy(item => item.DueDate)
                .ThenBy(item => item.Id)
                .Select(item =>
                    MapRentalItem(item, today)
                )
                .ToList();
            }
        );
    }

    // Retrieve an individual rental item
    public async Task<
        RentalServiceResult<RentalItemResponse>>
        GetRentalItemAsync(int rentalItemId)
    {
        if (rentalItemId <= 0)
        {
            return RentalServiceResult<RentalItemResponse>
                .InvalidRequest(
                    "Rental item ID must be greater than zero."
                );
        }

        return await _transactionService.ExecuteAsync<
            RentalServiceResult<RentalItemResponse>>(
            async () =>
            {
                var today =
                _businessDateProvider.GetToday();

                var item = await FindRentalItemAsync(
                rentalItemId
            );

                if (item == null)
                {
                    return RentalServiceResult<
                    RentalItemResponse>
                    .NotFound(
                        "Rental item does not exist."
                    );
                }

                var response = MapRentalItem(
                item,
                today
            );

                return RentalServiceResult<
                RentalItemResponse>
                .Success(response);
            }
        );
    }

    // Retrieve the extension history of a rental item
    public async Task<
        RentalServiceResult<
            List<RentalItemExtensionResponse>>>
        GetRentalItemExtensionsAsync(int rentalItemId)
    {
        if (rentalItemId <= 0)
        {
            return RentalServiceResult<
                List<RentalItemExtensionResponse>>
                .InvalidRequest(
                    "Rental item ID must be greater than zero."
                );
        }

        return await _transactionService.ExecuteAsync<
            RentalServiceResult<
                List<RentalItemExtensionResponse>>>(
            async () =>
            {
                var itemExists =
                await _context.RentalItems
                    .AnyAsync(item =>
                        item.Id == rentalItemId
                    );

                if (!itemExists)
                {
                    return RentalServiceResult<
                    List<RentalItemExtensionResponse>>
                    .NotFound(
                        "Rental item does not exist."
                    );
                }

                var extensions =
                await _context.RentalItemExtensions
                    .AsNoTracking()
                    .Where(extension =>
                        extension.RentalItemId ==
                            rentalItemId
                    )
                    .OrderByDescending(extension =>
                        extension.ExtendedAt
                    )
                    .ThenByDescending(extension =>
                        extension.Id
                    )
                    .ToListAsync();

                var response = extensions
                .Select(MapRentalItemExtension)
                .ToList();

                return RentalServiceResult<
                List<RentalItemExtensionResponse>>
                .Success(response);
            }
        );
    }

    // Validate the structure of a batch checkout request
    private RentalValidationResult ValidateCheckoutBatch(
        RentalCheckoutRequest? request)
    {
        if (request == null)
        {
            return RentalValidationResult.InvalidRequest(
                "Checkout request is required."
            );
        }

        if (request.RentalId <= 0)
        {
            return RentalValidationResult.InvalidRequest(
                "Rental ID must be greater than zero."
            );
        }

        if (request.Items == null ||
            request.Items.Count == 0)
        {
            return RentalValidationResult.InvalidRequest(
                "At least one rental item must be " +
                "selected for checkout."
            );
        }

        var rentalItemIds = new HashSet<int>();

        foreach (var item in request.Items)
        {
            if (item == null)
            {
                return RentalValidationResult.InvalidRequest(
                    "Checkout items cannot be null."
                );
            }

            if (item.RentalItemId <= 0)
            {
                return RentalValidationResult.InvalidRequest(
                    "Rental item ID must be greater than zero."
                );
            }

            // Prevent duplicate rental item IDs
            if (!rentalItemIds.Add(item.RentalItemId))
            {
                return RentalValidationResult.InvalidRequest(
                    $"Rental item {item.RentalItemId} " +
                    "appears more than once in the " +
                    "checkout request."
                );
            }

            // Reuse existing inspection validation
            var inspectionValidation =
                _availabilityService
                    .ValidateCheckoutInspection(
                        item.CheckoutCondition,
                        item.ConfirmInspection,
                        item.CheckoutNotes
                    );

            if (!inspectionValidation.IsValid)
            {
                return inspectionValidation;
            }
        }

        return RentalValidationResult.Success();
    }

    // Validate the parent rental and customer eligibility
    private async Task<RentalValidationResult>
        ValidateRentalForCheckoutAsync(
            Rental rental,
            DateOnly today)
    {
        if (rental.Status != RentalStatus.Active)
        {
            return RentalValidationResult.Conflict(
                "Only active rentals can be checked out."
            );
        }

        // Check customer eligibility
        var eligibilityValidation =
            await _eligibilityService
                .ValidateOperationAsync(
                    rental.CustomerId,
                    RentalOperation.Checkout,
                    today
                );

        if (!eligibilityValidation.IsValid)
        {
            return eligibilityValidation;
        }

        return RentalValidationResult.Success();
    }

    // Validate and prepare selected rental items for checkout
    private async Task<
        RentalServiceResult<List<RentalItem>>>
        PrepareCheckoutItemsAsync(
            Rental rental,
            List<RentalCheckoutItemRequest> items,
            DateOnly today)
    {
        // Create a lookup of items belonging to this rental
        var rentalItemsById = rental.RentalItems
            .ToDictionary(item => item.Id);

        var preparedItems = new List<RentalItem>();

        // Prevent checkout of the same physical unit twice
        var equipmentUnitIds = new HashSet<int>();

        foreach (var requestItem in items)
        {
            // Verify that the item belongs to this rental
            if (!rentalItemsById.TryGetValue(
                requestItem.RentalItemId,
                out var rentalItem))
            {
                // Distinguish missing items from items
                // belonging to another rental
                var itemExists =
                    await _context.RentalItems
                        .AnyAsync(item =>
                            item.Id ==
                                requestItem.RentalItemId
                        );

                if (!itemExists)
                {
                    return RentalServiceResult<
                        List<RentalItem>>
                        .NotFound(
                            $"Rental item " +
                            $"{requestItem.RentalItemId} " +
                            "does not exist."
                        );
                }

                return RentalServiceResult<
                    List<RentalItem>>
                    .InvalidRequest(
                        $"Rental item " +
                        $"{requestItem.RentalItemId} " +
                        "does not belong to the " +
                        "specified rental."
                    );
            }

            // Only reserved items can be checked out
            if (rentalItem.Status !=
                RentalItemStatus.Reserved)
            {
                return RentalServiceResult<
                    List<RentalItem>>
                    .Conflict(
                        $"Rental item {rentalItem.Id} " +
                        "is not reserved."
                    );
            }

            // Prevent duplicate physical equipment units
            if (!equipmentUnitIds.Add(
                rentalItem.EquipmentUnitId))
            {
                return RentalServiceResult<
                    List<RentalItem>>
                    .Conflict(
                        $"Equipment unit " +
                        $"{rentalItem.EquipmentUnitId} " +
                        "cannot be checked out more " +
                        "than once in the same batch."
                    );
            }

            // Reuse individual checkout validation
            var checkoutValidation =
                await _availabilityService
                    .ValidateCheckoutAsync(
                        rentalItem.Id,
                        today,
                        requestItem.CheckoutCondition,
                        requestItem.ConfirmInspection,
                        requestItem.CheckoutNotes
                    );

            if (!checkoutValidation.IsValid)
            {
                return RentalServiceResult<
                    List<RentalItem>>
                    .Failure(checkoutValidation);
            }

            // Add the validated entity to the prepared list
            preparedItems.Add(rentalItem);
        }

        return RentalServiceResult<
            List<RentalItem>>
            .Success(preparedItems);
    }

    // Apply checkout updates to a validated rental item
    private static void ApplyCheckout(
        RentalItem rentalItem,
        RentalCheckoutItemRequest request,
        DateOnly today,
        DateTime utcNow)
    {
        var equipmentUnit = rentalItem.EquipmentUnit
            ?? throw new InvalidOperationException(
                "Equipment unit must be loaded " +
                "before checkout."
            );

        var checkoutCondition = request.CheckoutCondition
            ?? throw new InvalidOperationException(
                "Checkout condition must be validated " +
                "before checkout."
            );

        // Update the rental item
        rentalItem.Status = RentalItemStatus.Active;

        rentalItem.CheckoutDate = today;

        rentalItem.CheckoutCondition = checkoutCondition;

        rentalItem.CheckoutNotes =
            string.IsNullOrWhiteSpace(request.CheckoutNotes)
                ? null
                : request.CheckoutNotes.Trim();

        rentalItem.UpdatedAt = utcNow;

        // Update the physical equipment unit
        equipmentUnit.Status = EquipmentUnitStatus.Rented;

        equipmentUnit.Condition = checkoutCondition;

        equipmentUnit.UpdatedAt = utcNow;
    }

    // Check out multiple rental items atomically
    public async Task<
        RentalServiceResult<RentalOperationResponse>>
        CheckoutRentalItemsAsync(
            RentalCheckoutRequest request)
    {
        // Validate request structure
        var requestValidation =
            ValidateCheckoutBatch(request);

        if (!requestValidation.IsValid)
        {
            return RentalServiceResult<
                RentalOperationResponse>
                .Failure(requestValidation);
        }

        return await _transactionService.ExecuteAsync<
            RentalServiceResult<RentalOperationResponse>>(
            async () =>
            {
                // Capture a consistent operation timestamp
                var utcNow =
                _businessDateProvider.GetUtcNow();

                var today =
                _businessDateProvider.GetBusinessDate(
                    new DateTimeOffset(utcNow)
                );

                // Load the parent rental with tracking enabled
                var rental = await FindRentalAsync(
                request.RentalId,
                trackChanges: true
            );

                if (rental == null)
                {
                    return RentalServiceResult<
                    RentalOperationResponse>
                    .NotFound(
                        "Rental does not exist."
                    );
                }

                // Validate parent rental and customer eligibility
                var rentalValidation =
                await ValidateRentalForCheckoutAsync(
                    rental,
                    today
                );

                if (!rentalValidation.IsValid)
                {
                    return RentalServiceResult<
                    RentalOperationResponse>
                    .Failure(rentalValidation);
                }

                // Validate every selected rental item
                var preparedItemsResult =
                await PrepareCheckoutItemsAsync(
                    rental,
                    request.Items,
                    today
                );

                if (!preparedItemsResult.IsSuccess)
                {
                    return preparedItemsResult
                    .ConvertFailure<
                        RentalOperationResponse>();
                }

                var preparedItems =
                preparedItemsResult.Data!;

                // Create a lookup of checkout request items
                var requestsById = request.Items
                .ToDictionary(
                    item => item.RentalItemId
                );

                // Apply updates only after all validation succeeds
                foreach (var rentalItem in preparedItems)
                {
                    var checkoutRequest =
                    requestsById[rentalItem.Id];

                    ApplyCheckout(
                    rentalItem,
                    checkoutRequest,
                    today,
                    utcNow
                );
                }

                // Update the parent rental timestamp
                rental.UpdatedAt = utcNow;

                // Save all changes atomically
                await _context.SaveChangesAsync();

                // Generate the operation response
                var response = MapRentalOperation(
                rental,
                preparedItems,
                "Rental items checked out successfully.",
                today
            );

                return RentalServiceResult<
                RentalOperationResponse>
                .Success(response);
            }
        );
    }

    // Validate the structure of a batch return request
    private RentalValidationResult ValidateReturnBatch(
        RentalReturnRequest? request)
    {
        if (request == null)
        {
            return RentalValidationResult.InvalidRequest(
                "Return request is required."
            );
        }

        if (request.RentalId <= 0)
        {
            return RentalValidationResult.InvalidRequest(
                "Rental ID must be greater than zero."
            );
        }

        if (request.Items == null ||
            request.Items.Count == 0)
        {
            return RentalValidationResult.InvalidRequest(
                "At least one rental item must be " +
                "selected for return."
            );
        }

        var rentalItemIds = new HashSet<int>();

        foreach (var item in request.Items)
        {
            if (item == null)
            {
                return RentalValidationResult.InvalidRequest(
                    "Return items cannot be null."
                );
            }

            if (item.RentalItemId <= 0)
            {
                return RentalValidationResult.InvalidRequest(
                    "Rental item ID must be greater than zero."
                );
            }

            // Prevent duplicate rental item IDs
            if (!rentalItemIds.Add(item.RentalItemId))
            {
                return RentalValidationResult.InvalidRequest(
                    $"Rental item {item.RentalItemId} " +
                    "appears more than once in the " +
                    "return request."
                );
            }

            // Validate the submitted return condition
            if (!item.ReturnCondition.HasValue)
            {
                return RentalValidationResult.InvalidRequest(
                    "Return condition is required."
                );
            }

            if (!Enum.IsDefined(item.ReturnCondition.Value))
            {
                return RentalValidationResult.InvalidRequest(
                    "Invalid return condition."
                );
            }

            // Validate return notes length
            if (item.ReturnNotes != null &&
                item.ReturnNotes.Length > 1000)
            {
                return RentalValidationResult.InvalidRequest(
                    "Return notes cannot exceed 1000 characters."
                );
            }

            // Determine whether maintenance is required
            var requiresMaintenance =
                _availabilityService
                    .RequiresMaintenanceOnReturn(
                        item.ReturnCondition.Value,
                        item.MaintenanceRequiredOnReturn
                    );

            if (requiresMaintenance &&
                string.IsNullOrWhiteSpace(item.ReturnNotes))
            {
                return RentalValidationResult.InvalidRequest(
                    "Return notes are required when equipment " +
                    "requires maintenance."
                );
            }

            // Reuse existing damage fee validation
            var damageFeeValidation =
                _pricingService.ValidateDamageFee(
                    item.DamageFee,
                    item.DamageFeeReason
                );

            if (!damageFeeValidation.IsValid)
            {
                return damageFeeValidation;
            }
        }

        return RentalValidationResult.Success();
    }

    // Validate the parent rental before returning items
    private static RentalValidationResult ValidateRentalForReturn(
        Rental rental)
    {
        if (rental.Status != RentalStatus.Active)
        {
            return RentalValidationResult.Conflict(
                "Only active rentals can accept returns."
            );
        }

        return RentalValidationResult.Success();
    }

    // Validate an individual rental item before return
    private RentalValidationResult ValidateItemForReturn(
        RentalItem rentalItem,
        RentalReturnItemRequest request,
        DateOnly today)
    {
        // Only borrowed or overdue items can be returned
        if (rentalItem.Status != RentalItemStatus.Active)
        {
            return RentalValidationResult.Conflict(
                $"Rental item {rentalItem.Id} is not " +
                "currently borrowed."
            );
        }

        // Verify that the physical equipment unit exists
        var equipmentUnit = rentalItem.EquipmentUnit;

        if (equipmentUnit == null)
        {
            return RentalValidationResult.Conflict(
                $"Equipment unit for rental item " +
                $"{rentalItem.Id} could not be found."
            );
        }

        // The physical unit must currently be rented
        if (equipmentUnit.Status != EquipmentUnitStatus.Rented)
        {
            return RentalValidationResult.Conflict(
                $"Equipment unit {equipmentUnit.AssetTag} " +
                "is not currently marked as rented."
            );
        }

        // Verify the historical checkout date
        if (!rentalItem.CheckoutDate.HasValue)
        {
            return RentalValidationResult.Conflict(
                $"Rental item {rentalItem.Id} does not " +
                "have a recorded checkout date."
            );
        }

        // Prevent returning before the checkout date
        if (today < rentalItem.CheckoutDate.Value)
        {
            return RentalValidationResult.Conflict(
                "Return date cannot be before the " +
                "checkout date."
            );
        }

        // Prevent inconsistent or repeated returns
        if (rentalItem.ReturnDate.HasValue)
        {
            return RentalValidationResult.Conflict(
                $"Rental item {rentalItem.Id} already " +
                "has a recorded return date."
            );
        }

        // Ensure costs have not already been finalized
        if (rentalItem.FinalBaseCost.HasValue ||
            rentalItem.FinalLateFee.HasValue)
        {
            return RentalValidationResult.Conflict(
                $"Rental item {rentalItem.Id} already " +
                "has finalized rental costs."
            );
        }

        // Validate the return inspection against checkout
        var inspectionValidation =
            _availabilityService.ValidateReturnInspection(
                rentalItem.CheckoutCondition,
                request.ReturnCondition,
                request.MaintenanceRequiredOnReturn,
                request.ReturnNotes
            );

        if (!inspectionValidation.IsValid)
        {
            return inspectionValidation;
        }

        return RentalValidationResult.Success();
    }

    // Prepare and validate all selected rental items for return
    private async Task<
        RentalServiceResult<List<RentalItem>>>
        PrepareReturnItemsAsync(
            Rental rental,
            List<RentalReturnItemRequest> items,
            DateOnly today)
    {
        // Create a lookup of items belonging to this rental
        var rentalItemsById = rental.RentalItems
            .ToDictionary(item => item.Id);

        var preparedItems = new List<RentalItem>();

        var equipmentUnitIds = new HashSet<int>();

        foreach (var requestItem in items)
        {
            // Verify that the item belongs to this rental
            if (!rentalItemsById.TryGetValue(
                    requestItem.RentalItemId,
                    out var rentalItem))
            {
                // Distinguish missing items from wrong rentals
                var itemExists = await _context.RentalItems
                    .AnyAsync(item =>
                        item.Id == requestItem.RentalItemId
                    );

                if (!itemExists)
                {
                    return RentalServiceResult<
                        List<RentalItem>>
                        .NotFound(
                            $"Rental item " +
                            $"{requestItem.RentalItemId} " +
                            "does not exist."
                        );
                }

                return RentalServiceResult<
                    List<RentalItem>>
                    .InvalidRequest(
                        $"Rental item " +
                        $"{requestItem.RentalItemId} " +
                        "does not belong to this rental."
                    );
            }

            // Validate the item's current state and inspection
            var itemValidation = ValidateItemForReturn(
                rentalItem,
                requestItem,
                today
            );

            if (!itemValidation.IsValid)
            {
                return RentalServiceResult<
                    List<RentalItem>>
                    .Failure(itemValidation);
            }

            // Prevent returning the same physical unit twice
            if (!equipmentUnitIds.Add(
                    rentalItem.EquipmentUnitId))
            {
                return RentalServiceResult<
                    List<RentalItem>>
                    .Conflict(
                        $"Equipment unit " +
                        $"{rentalItem.EquipmentUnitId} " +
                        "appears more than once in the " +
                        "return batch."
                    );
            }

            // Ensure no other active rental item uses this unit
            var hasOtherActiveItem =
                await _context.RentalItems.AnyAsync(item =>
                    item.EquipmentUnitId ==
                        rentalItem.EquipmentUnitId &&
                    item.Id != rentalItem.Id &&
                    item.Status == RentalItemStatus.Active
                );

            if (hasOtherActiveItem)
            {
                return RentalServiceResult<
                    List<RentalItem>>
                    .Conflict(
                        $"Equipment unit " +
                        $"{rentalItem.EquipmentUnitId} " +
                        "is associated with another " +
                        "active rental item."
                    );
            }

            // Add the validated tracked entity
            preparedItems.Add(rentalItem);
        }

        return RentalServiceResult<
            List<RentalItem>>
            .Success(preparedItems);
    }

    // Determine the parent rental status from all rental items
    private static RentalStatus DetermineRentalStatus(
        Rental rental)
    {
        ArgumentNullException.ThrowIfNull(rental);

        // A rental must contain at least one item
        if (rental.RentalItems.Count == 0)
        {
            throw new InvalidOperationException(
                "Cannot determine the status of a rental " +
                "without rental items."
            );
        }

        // Ensure all rental item statuses are valid
        if (rental.RentalItems.Any(item =>
            !Enum.IsDefined(item.Status)))
        {
            throw new InvalidOperationException(
                "The rental contains an invalid " +
                "rental item status."
            );
        }

        // Any unresolved item keeps the rental active
        var hasOutstandingItems = rental.RentalItems.Any(
            item =>
                item.Status == RentalItemStatus.Reserved ||
                item.Status == RentalItemStatus.Active
        );

        if (hasOutstandingItems)
        {
            return RentalStatus.Active;
        }

        // All items are resolved, with at least one return
        var hasReturnedItems = rental.RentalItems.Any(
            item => item.Status == RentalItemStatus.Returned
        );

        if (hasReturnedItems)
        {
            return RentalStatus.Completed;
        }

        // All remaining items must be cancelled
        if (rental.RentalItems.All(
            item => item.Status == RentalItemStatus.Cancelled))
        {
            return RentalStatus.Cancelled;
        }

        throw new InvalidOperationException(
            "Unable to determine the parent rental status."
        );
    }

    // Recalculate and update the parent rental status
    private static void RecalculateRentalStatus(
        Rental rental,
        DateTime utcNow)
    {
        ArgumentNullException.ThrowIfNull(rental);

        var newStatus = DetermineRentalStatus(rental);

        // Prevent reopening or changing a terminal rental
        if (rental.Status != RentalStatus.Active &&
            rental.Status != newStatus)
        {
            throw new InvalidOperationException(
                "A completed or cancelled rental " +
                "cannot change its status."
            );
        }

        rental.Status = newStatus;

        switch (newStatus)
        {
            case RentalStatus.Active:
                rental.CompletedAt = null;
                rental.CancelledAt = null;
                break;

            case RentalStatus.Completed:
                rental.CompletedAt ??= utcNow;
                rental.CancelledAt = null;
                break;

            case RentalStatus.Cancelled:
                rental.CancelledAt ??= utcNow;
                rental.CompletedAt = null;
                break;

            default:
                throw new InvalidOperationException(
                    "Invalid parent rental status."
                );
        }

        rental.UpdatedAt = utcNow;
    }

    // Generate warnings for reservations affected by maintenance
    private async Task<List<string>>
        GetAffectedReservationWarningsAsync(
            IEnumerable<int> equipmentUnitIds,
            DateOnly today)
    {
        ArgumentNullException.ThrowIfNull(equipmentUnitIds);

        // Remove duplicate equipment unit IDs
        var unitIds = equipmentUnitIds
            .Distinct()
            .ToList();

        // No affected equipment units
        if (unitIds.Count == 0)
        {
            return new List<string>();
        }

        // Retrieve outstanding reservations for affected units
        var affectedReservations = await _context.RentalItems
            .AsNoTracking()
            .Where(item =>
                unitIds.Contains(item.EquipmentUnitId) &&
                item.Status == RentalItemStatus.Reserved &&
                item.Rental!.Status == RentalStatus.Active &&
                item.DueDate >= today
            )
            .OrderBy(item => item.StartDate)
            .ThenBy(item => item.DueDate)
            .ThenBy(item => item.Id)
            .Select(item => new
            {
                RentalItemId = item.Id,
                item.RentalId,
                item.EquipmentUnitId,
                AssetTag = item.EquipmentUnit!.AssetTag,
                EquipmentName =
                    item.EquipmentUnit!.Equipment!.Name,
                item.StartDate,
                item.DueDate
            })
            .ToListAsync();

        // Generate a warning for each affected reservation
        var warnings = affectedReservations
            .Select(item =>
                $"Equipment unit {item.AssetTag} " +
                $"({item.EquipmentName}) requires maintenance. " +
                $"Reservation {GetRentalReference(item.RentalId)} " +
                $"(rental item #{item.RentalItemId}, " +
                $"{item.StartDate:yyyy-MM-dd} to " +
                $"{item.DueDate:yyyy-MM-dd}) " +
                "may be affected and requires staff attention."
            )
            .ToList();

        return warnings;
    }

    // Apply return updates to a validated rental item
    private void ApplyReturn(
        RentalItem rentalItem,
        RentalReturnItemRequest request,
        DateOnly today,
        DateTime utcNow)
    {
        var equipmentUnit = rentalItem.EquipmentUnit
            ?? throw new InvalidOperationException(
                "Equipment unit must be loaded " +
                "before return."
            );

        var returnCondition = request.ReturnCondition
            ?? throw new InvalidOperationException(
                "Return condition must be validated " +
                "before return."
            );

        // Determine whether maintenance is required
        var requiresMaintenance =
            _availabilityService.RequiresMaintenanceOnReturn(
                returnCondition,
                request.MaintenanceRequiredOnReturn
            );

        // Finalize costs before changing the item status
        _pricingService.FinalizeItemCost(
            rentalItem,
            today,
            request.DamageFee,
            request.DamageFeeReason
        );

        // Update the rental item
        rentalItem.Status = RentalItemStatus.Returned;

        rentalItem.ReturnDate = today;

        rentalItem.ReturnCondition = returnCondition;

        rentalItem.ReturnNotes =
            string.IsNullOrWhiteSpace(request.ReturnNotes)
                ? null
                : request.ReturnNotes.Trim();

        rentalItem.MaintenanceRequiredOnReturn =
            requiresMaintenance;

        rentalItem.UpdatedAt = utcNow;

        // Update the physical equipment unit
        equipmentUnit.Status = requiresMaintenance
            ? EquipmentUnitStatus.Maintenance
            : EquipmentUnitStatus.Available;

        equipmentUnit.Condition = returnCondition;

        equipmentUnit.UpdatedAt = utcNow;
    }

    // Return multiple rental items atomically
    public async Task<
        RentalServiceResult<RentalOperationResponse>>
        ReturnRentalItemsAsync(
            RentalReturnRequest request)
    {
        // Validate request structure
        var requestValidation =
            ValidateReturnBatch(request);

        if (!requestValidation.IsValid)
        {
            return RentalServiceResult<
                RentalOperationResponse>
                .Failure(requestValidation);
        }

        return await _transactionService.ExecuteAsync<
            RentalServiceResult<RentalOperationResponse>>(
            async () =>
            {
                // Capture a consistent operation timestamp
                var utcNow =
                _businessDateProvider.GetUtcNow();

                var today =
                _businessDateProvider.GetBusinessDate(
                    new DateTimeOffset(utcNow)
                );

                // Load the parent rental with tracking enabled
                var rental = await FindRentalAsync(
                request.RentalId,
                trackChanges: true
            );

                if (rental == null)
                {
                    return RentalServiceResult<
                    RentalOperationResponse>
                    .NotFound(
                        "Rental does not exist."
                    );
                }

                // Validate the parent rental
                var rentalValidation =
                ValidateRentalForReturn(rental);

                if (!rentalValidation.IsValid)
                {
                    return RentalServiceResult<
                    RentalOperationResponse>
                    .Failure(rentalValidation);
                }

                // Validate every selected rental item
                var preparedItemsResult =
                await PrepareReturnItemsAsync(
                    rental,
                    request.Items,
                    today
                );

                if (!preparedItemsResult.IsSuccess)
                {
                    return preparedItemsResult
                    .ConvertFailure<
                        RentalOperationResponse>();
                }

                var preparedItems =
                preparedItemsResult.Data!;

                // Create a lookup of return request items
                var requestsById = request.Items
                .ToDictionary(
                    item => item.RentalItemId
                );

                // Track units requiring maintenance
                var maintenanceUnitIds =
                new HashSet<int>();

                // Apply updates only after validation succeeds
                foreach (var rentalItem in preparedItems)
                {
                    var returnRequest =
                    requestsById[rentalItem.Id];

                    ApplyReturn(
                    rentalItem,
                    returnRequest,
                    today,
                    utcNow
                );

                    if (rentalItem.MaintenanceRequiredOnReturn)
                    {
                        maintenanceUnitIds.Add(
                        rentalItem.EquipmentUnitId
                    );
                    }
                }

                // Recalculate the parent rental status
                RecalculateRentalStatus(
                rental,
                utcNow
            );

                // Identify affected outstanding reservations
                var warnings =
                await GetAffectedReservationWarningsAsync(
                    maintenanceUnitIds,
                    today
                );

                // Save all changes atomically
                await _context.SaveChangesAsync();

                // Generate the operation response
                var response = MapRentalOperation(
                rental,
                preparedItems,
                "Rental items returned successfully.",
                today,
                warnings
            );

                return RentalServiceResult<
                RentalOperationResponse>
                .Success(response);
            }
        );
    }

    // Validate rental notes update request
    private static RentalValidationResult ValidateRentalNotesRequest(
        int rentalId,
        RentalNotesRequest? request)
    {
        if (rentalId <= 0)
        {
            return RentalValidationResult.InvalidRequest(
                "Rental ID must be greater than zero."
            );
        }

        if (request == null)
        {
            return RentalValidationResult.InvalidRequest(
                "Rental notes request is required."
            );
        }

        if (request.Notes != null &&
            request.Notes.Length > 2000)
        {
            return RentalValidationResult.InvalidRequest(
                "Rental notes cannot exceed 2000 characters."
            );
        }

        return RentalValidationResult.Success();
    }

    // Update notes for an active rental
    public async Task<RentalServiceResult<RentalOperationResponse>>
        UpdateRentalNotesAsync(
            int rentalId,
            RentalNotesRequest request)
    {
        // Validate request structure
        var requestValidation =
            ValidateRentalNotesRequest(
                rentalId,
                request
            );

        if (!requestValidation.IsValid)
        {
            return RentalServiceResult<RentalOperationResponse>
                .Failure(requestValidation);
        }

        return await _transactionService.ExecuteAsync<
            RentalServiceResult<RentalOperationResponse>>(
            async () =>
            {
                // Capture operation timestamp
                var utcNow =
                _businessDateProvider.GetUtcNow();

                var today =
                _businessDateProvider.GetBusinessDate(
                    new DateTimeOffset(utcNow)
                );

                // Load rental with tracking enabled
                var rental = await FindRentalAsync(
                rentalId,
                trackChanges: true
            );

                if (rental == null)
                {
                    return RentalServiceResult<
                    RentalOperationResponse>
                    .NotFound(
                        "Rental does not exist."
                    );
                }

                // Only active rentals can be modified
                if (rental.Status != RentalStatus.Active)
                {
                    return RentalServiceResult<
                    RentalOperationResponse>
                    .Conflict(
                        "Only active rentals can be modified."
                    );
                }

                // Update rental notes
                rental.Notes =
                string.IsNullOrWhiteSpace(request.Notes)
                    ? null
                    : request.Notes.Trim();

                rental.UpdatedAt = utcNow;

                // Save changes
                await _context.SaveChangesAsync();

                // Generate operation response
                var response = MapRentalOperation(
                rental,
                Array.Empty<RentalItem>(),
                "Rental notes updated successfully.",
                today
            );

                return RentalServiceResult<
                RentalOperationResponse>
                .Success(response);
            }
        );
    }

    // Validate shared rental item modification requirements
    private static RentalValidationResult
        ValidateItemForModification(
            RentalItem rentalItem,
            RentalItemStatus requiredStatus)
    {
        ArgumentNullException.ThrowIfNull(rentalItem);

        // Verify parent rental is loaded
        if (rentalItem.Rental == null)
        {
            return RentalValidationResult.Conflict(
                "Parent rental information is unavailable."
            );
        }

        // Only active parent rentals can be modified
        if (rentalItem.Rental.Status != RentalStatus.Active)
        {
            return RentalValidationResult.Conflict(
                "Only active rentals can be modified."
            );
        }

        // Verify the required rental item status
        if (rentalItem.Status != requiredStatus)
        {
            return RentalValidationResult.Conflict(
                $"Rental item {rentalItem.Id} must have " +
                $"a status of {requiredStatus} " +
                "for this operation."
            );
        }

        // Verify physical equipment unit is loaded
        if (rentalItem.EquipmentUnit == null)
        {
            return RentalValidationResult.Conflict(
                $"Equipment unit information for rental " +
                $"item {rentalItem.Id} is unavailable."
            );
        }

        return RentalValidationResult.Success();
    }

    // Validate rental item modification and customer eligibility
    private async Task<RentalValidationResult>
        ValidateItemModificationAsync(
            RentalItem rentalItem,
            RentalOperation operation,
            DateOnly today)
    {
        // Determine required stored rental item status
        var requiredStatus = operation switch
        {
            RentalOperation.Reschedule =>
                RentalItemStatus.Reserved,

            RentalOperation.Replace =>
                RentalItemStatus.Reserved,

            RentalOperation.Extend =>
                RentalItemStatus.Active,

            RentalOperation.ExtendOverdue =>
                RentalItemStatus.Active,

            _ => throw new ArgumentOutOfRangeException(
                nameof(operation),
                operation,
                "Unsupported rental item modification operation."
            )
        };

        // Validate shared modification requirements
        var itemValidation =
            ValidateItemForModification(
                rentalItem,
                requiredStatus
            );

        if (!itemValidation.IsValid)
        {
            return itemValidation;
        }

        // Validate customer eligibility
        var eligibilityValidation =
            await _eligibilityService.ValidateOperationAsync(
                rentalItem.Rental!.CustomerId,
                operation,
                today
            );

        if (!eligibilityValidation.IsValid)
        {
            return eligibilityValidation;
        }

        return RentalValidationResult.Success();
    }

    // Validate reschedule request
    private RentalValidationResult ValidateRescheduleRequest(
        int rentalItemId,
        RentalItemDatesRequest? request,
        DateOnly today)
    {
        if (rentalItemId <= 0)
        {
            return RentalValidationResult.InvalidRequest(
                "Rental item ID must be greater than zero."
            );
        }

        if (request == null)
        {
            return RentalValidationResult.InvalidRequest(
                "Reschedule request is required."
            );
        }

        if (!request.StartDate.HasValue ||
            !request.DueDate.HasValue)
        {
            return RentalValidationResult.InvalidRequest(
                "Start date and due date are required."
            );
        }

        return _availabilityService.ValidateReservationDates(
            request.StartDate.Value,
            request.DueDate.Value,
            today
        );
    }

    // Reschedule an existing reserved rental item
    public async Task<RentalServiceResult<RentalOperationResponse>>
        RescheduleRentalItemAsync(
            int rentalItemId,
            RentalItemDatesRequest request)
    {
        return await _transactionService.ExecuteAsync<
            RentalServiceResult<RentalOperationResponse>>(
            async () =>
            {
                // Capture operation timestamp and business date
                var utcNow =
                _businessDateProvider.GetUtcNow();

                var today =
                _businessDateProvider.GetBusinessDate(
                    new DateTimeOffset(utcNow)
                );

                // Validate request
                var requestValidation =
                ValidateRescheduleRequest(
                    rentalItemId,
                    request,
                    today
                );

                if (!requestValidation.IsValid)
                {
                    return RentalServiceResult<
                    RentalOperationResponse>
                    .Failure(requestValidation);
                }

                // Load rental item
                var rentalItem = await FindRentalItemAsync(
                rentalItemId,
                trackChanges: true
            );

                if (rentalItem == null)
                {
                    return RentalServiceResult<
                    RentalOperationResponse>
                    .NotFound(
                        "Rental item does not exist."
                    );
                }

                // Validate item status and customer eligibility
                var modificationValidation =
                await ValidateItemModificationAsync(
                    rentalItem,
                    RentalOperation.Reschedule,
                    today
                );

                if (!modificationValidation.IsValid)
                {
                    return RentalServiceResult<
                    RentalOperationResponse>
                    .Failure(modificationValidation);
                }

                // Validate equipment availability and date conflicts
                var availabilityValidation =
                await _availabilityService.ValidateRescheduleAsync(
                    rentalItemId,
                    request.StartDate!.Value,
                    request.DueDate!.Value,
                    today
                );

                if (!availabilityValidation.IsValid)
                {
                    return RentalServiceResult<
                    RentalOperationResponse>
                    .Failure(availabilityValidation);
                }

                // Load complete parent rental
                var rental = await FindRentalAsync(
                rentalItem.RentalId,
                trackChanges: true
            );

                if (rental == null)
                {
                    return RentalServiceResult<
                    RentalOperationResponse>
                    .NotFound(
                        "Parent rental does not exist."
                    );
                }

                // Apply new reservation dates
                rentalItem.StartDate =
                request.StartDate.Value;

                rentalItem.DueDate =
                request.DueDate.Value;

                rentalItem.UpdatedAt = utcNow;

                rental.UpdatedAt = utcNow;

                // Save changes
                await _context.SaveChangesAsync();

                // Generate operation response
                var response = MapRentalOperation(
                rental,
                new[] { rentalItem },
                "Rental item rescheduled successfully.",
                today
            );

                return RentalServiceResult<
                RentalOperationResponse>
                .Success(response);
            }
        );
    }

    // Validate equipment replacement request
    private static RentalValidationResult ValidateReplacementRequest(
        int rentalItemId,
        RentalItemReplaceRequest? request)
    {
        if (rentalItemId <= 0)
        {
            return RentalValidationResult.InvalidRequest(
                "Rental item ID must be greater than zero."
            );
        }

        if (request == null)
        {
            return RentalValidationResult.InvalidRequest(
                "Equipment replacement request is required."
            );
        }

        if (request.EquipmentUnitId <= 0)
        {
            return RentalValidationResult.InvalidRequest(
                "Replacement equipment unit ID must be greater than zero."
            );
        }

        return RentalValidationResult.Success();
    }

    // Replace the physical equipment unit of a reservation
    public async Task<RentalServiceResult<RentalOperationResponse>>
        ReplaceRentalItemAsync(
            int rentalItemId,
            RentalItemReplaceRequest request)
    {
        // Validate request structure
        var requestValidation =
            ValidateReplacementRequest(
                rentalItemId,
                request
            );

        if (!requestValidation.IsValid)
        {
            return RentalServiceResult<RentalOperationResponse>
                .Failure(requestValidation);
        }

        return await _transactionService.ExecuteAsync<
            RentalServiceResult<RentalOperationResponse>>(
            async () =>
            {
                // Capture operation timestamp and business date
                var utcNow =
                _businessDateProvider.GetUtcNow();

                var today =
                _businessDateProvider.GetBusinessDate(
                    new DateTimeOffset(utcNow)
                );

                // Load existing rental item
                var rentalItem = await FindRentalItemAsync(
                rentalItemId,
                trackChanges: true
            );

                if (rentalItem == null)
                {
                    return RentalServiceResult<
                    RentalOperationResponse>
                    .NotFound(
                        "Rental item does not exist."
                    );
                }

                // Validate item status and customer eligibility
                var modificationValidation =
                await ValidateItemModificationAsync(
                    rentalItem,
                    RentalOperation.Replace,
                    today
                );

                if (!modificationValidation.IsValid)
                {
                    return RentalServiceResult<
                    RentalOperationResponse>
                    .Failure(modificationValidation);
                }

                // Validate replacement equipment availability
                var availabilityValidation =
                await _availabilityService.ValidateReplacementAsync(
                    rentalItemId,
                    request.EquipmentUnitId,
                    today
                );

                if (!availabilityValidation.IsValid)
                {
                    return RentalServiceResult<
                    RentalOperationResponse>
                    .Failure(availabilityValidation);
                }

                // Load replacement equipment unit
                var replacementUnit =
                await _context.EquipmentUnits
                    .Include(unit => unit.Equipment)
                    .FirstOrDefaultAsync(
                        unit => unit.Id ==
                            request.EquipmentUnitId
                    );

                if (replacementUnit == null)
                {
                    return RentalServiceResult<
                    RentalOperationResponse>
                    .NotFound(
                        "Replacement equipment unit does not exist."
                    );
                }

                // Load complete parent rental
                var rental = await FindRentalAsync(
                rentalItem.RentalId,
                trackChanges: true
            );

                if (rental == null)
                {
                    return RentalServiceResult<
                    RentalOperationResponse>
                    .NotFound(
                        "Parent rental does not exist."
                    );
                }

                // Replace assigned physical equipment unit
                rentalItem.EquipmentUnitId =
                replacementUnit.Id;

                rentalItem.EquipmentUnit =
                replacementUnit;

                rentalItem.UpdatedAt = utcNow;

                rental.UpdatedAt = utcNow;

                // Save changes
                await _context.SaveChangesAsync();

                // Generate operation response
                var response = MapRentalOperation(
                rental,
                new[] { rentalItem },
                "Rental equipment unit replaced successfully.",
                today
            );

                return RentalServiceResult<
                RentalOperationResponse>
                .Success(response);
            }
        );
    }

    // Validate rental item extension request
    private static RentalValidationResult ValidateExtensionRequest(
        int rentalItemId,
        RentalItemExtendRequest? request,
        DateOnly today)
    {
        if (rentalItemId <= 0)
        {
            return RentalValidationResult.InvalidRequest(
                "Rental item ID must be greater than zero."
            );
        }

        if (request == null)
        {
            return RentalValidationResult.InvalidRequest(
                "Extension request is required."
            );
        }

        if (!request.NewDueDate.HasValue)
        {
            return RentalValidationResult.InvalidRequest(
                "New due date is required."
            );
        }

        if (request.NewDueDate.Value < today)
        {
            return RentalValidationResult.InvalidRequest(
                "The new due date cannot be in the past."
            );
        }

        if (request.Reason != null &&
            request.Reason.Length > 1000)
        {
            return RentalValidationResult.InvalidRequest(
                "Extension reason cannot exceed 1000 characters."
            );
        }

        return RentalValidationResult.Success();
    }

    // Determine the appropriate customer eligibility operation
    private static RentalOperation GetExtensionOperation(
        RentalItem rentalItem,
        DateOnly today)
    {
        ArgumentNullException.ThrowIfNull(rentalItem);

        return IsItemOverdue(rentalItem, today)
            ? RentalOperation.ExtendOverdue
            : RentalOperation.Extend;
    }

    // Apply an extension and create its history record
    private RentalItemExtension ApplyExtension(
        RentalItem rentalItem,
        RentalItemExtendRequest request,
        DateOnly today,
        DateTime utcNow)
    {
        if (!request.NewDueDate.HasValue)
        {
            throw new InvalidOperationException(
                "A valid new due date is required."
            );
        }

        // Preserve the previous due date
        var previousDueDate = rentalItem.DueDate;

        var newDueDate = request.NewDueDate.Value;

        // Calculate historical overdue days
        var overdueDays =
            _pricingService.CalculateHistoricalOverdueDays(
                previousDueDate,
                today
            );

        // Calculate historical late surcharge
        var lateSurcharge =
            _pricingService.CalculateExtensionLateSurcharge(
                overdueDays,
                rentalItem.DailyPrice,
                rentalItem.LateFeeMultiplier
            );

        // Create extension history record
        var extension = new RentalItemExtension
        {
            RentalItemId = rentalItem.Id,

            RentalItem = rentalItem,

            PreviousDueDate = previousDueDate,

            NewDueDate = newDueDate,

            ExtensionDate = today,

            OverdueDaysBeforeExtension = overdueDays,

            LateSurcharge = lateSurcharge,

            Reason = string.IsNullOrWhiteSpace(request.Reason)
                ? null
                : request.Reason.Trim(),

            ExtendedAt = utcNow
        };

        // Update rental item
        rentalItem.DueDate = newDueDate;

        rentalItem.UpdatedAt = utcNow;

        return extension;
    }

    // Extend an existing borrowed rental item
    public async Task<RentalServiceResult<RentalOperationResponse>>
        ExtendRentalItemAsync(
            int rentalItemId,
            RentalItemExtendRequest request)
    {
        return await _transactionService.ExecuteAsync<
            RentalServiceResult<RentalOperationResponse>>(
            async () =>
            {
                // Capture operation timestamp and business date
                var utcNow =
                _businessDateProvider.GetUtcNow();

                var today =
                _businessDateProvider.GetBusinessDate(
                    new DateTimeOffset(utcNow)
                );

                // Validate extension request
                var requestValidation =
                ValidateExtensionRequest(
                    rentalItemId,
                    request,
                    today
                );

                if (!requestValidation.IsValid)
                {
                    return RentalServiceResult<
                    RentalOperationResponse>
                    .Failure(requestValidation);
                }

                // Load existing rental item
                var rentalItem = await FindRentalItemAsync(
                rentalItemId,
                trackChanges: true
            );

                if (rentalItem == null)
                {
                    return RentalServiceResult<
                    RentalOperationResponse>
                    .NotFound(
                        "Rental item does not exist."
                    );
                }

                // Determine normal or overdue extension
                var operation = GetExtensionOperation(
                rentalItem,
                today
            );

                // Validate item status and customer eligibility
                var modificationValidation =
                await ValidateItemModificationAsync(
                    rentalItem,
                    operation,
                    today
                );

                if (!modificationValidation.IsValid)
                {
                    return RentalServiceResult<
                    RentalOperationResponse>
                    .Failure(modificationValidation);
                }

                // Validate extension availability
                var availabilityValidation =
                await _availabilityService.ValidateExtensionAsync(
                    rentalItemId,
                    request.NewDueDate!.Value,
                    today,
                    request.Reason,
                    request.ConfirmOverdueExtension
                );

                if (!availabilityValidation.IsValid)
                {
                    return RentalServiceResult<
                    RentalOperationResponse>
                    .Failure(availabilityValidation);
                }

                // Load complete parent rental
                var rental = await FindRentalAsync(
                rentalItem.RentalId,
                trackChanges: true
            );

                if (rental == null)
                {
                    return RentalServiceResult<
                    RentalOperationResponse>
                    .NotFound(
                        "Parent rental does not exist."
                    );
                }

                // Apply extension and prepare history
                var extension = ApplyExtension(
                rentalItem,
                request,
                today,
                utcNow
            );

                // Add extension history to the database context
                _context.RentalItemExtensions.Add(extension);

                // Update parent rental timestamp
                rental.UpdatedAt = utcNow;

                // Save all changes atomically
                await _context.SaveChangesAsync();

                // Determine success message
                var message =
                operation == RentalOperation.ExtendOverdue
                    ? "Overdue rental item extended successfully."
                    : "Rental item extended successfully.";

                // Generate operation response
                var response = MapRentalOperation(
                rental,
                new[] { rentalItem },
                message,
                today
            );

                return RentalServiceResult<
                RentalOperationResponse>
                .Success(response);
            }
        );
    }

    // Validate shared cancellation reason and notes
    private static RentalValidationResult ValidateCancellationReason(
        RentalCancellationReason? reason,
        string? notes)
    {
        if (!reason.HasValue)
        {
            return RentalValidationResult.InvalidRequest(
                "Cancellation reason is required."
            );
        }

        if (!Enum.IsDefined(reason.Value))
        {
            return RentalValidationResult.InvalidRequest(
                "Invalid cancellation reason."
            );
        }

        if (notes != null && notes.Length > 1000)
        {
            return RentalValidationResult.InvalidRequest(
                "Cancellation notes cannot exceed 1000 characters."
            );
        }

        if (reason.Value == RentalCancellationReason.Other &&
            string.IsNullOrWhiteSpace(notes))
        {
            return RentalValidationResult.InvalidRequest(
                "Cancellation notes are required when the reason is Other."
            );
        }

        return RentalValidationResult.Success();
    }

    // Validate entire rental cancellation request
    private static RentalValidationResult
        ValidateRentalCancellationRequest(
            int rentalId,
            RentalCancellationRequest? request)
    {
        if (rentalId <= 0)
        {
            return RentalValidationResult.InvalidRequest(
                "Rental ID must be greater than zero."
            );
        }

        if (request == null)
        {
            return RentalValidationResult.InvalidRequest(
                "Cancellation request is required."
            );
        }

        return ValidateCancellationReason(
            request.Reason,
            request.Notes
        );
    }

    // Validate batch rental item cancellation request
    private static RentalValidationResult
        ValidateItemsCancellationRequest(
            RentalItemsCancellationRequest? request)
    {
        if (request == null)
        {
            return RentalValidationResult.InvalidRequest(
                "Cancellation request is required."
            );
        }

        if (request.RentalId <= 0)
        {
            return RentalValidationResult.InvalidRequest(
                "Rental ID must be greater than zero."
            );
        }

        if (request.RentalItemIds == null ||
            request.RentalItemIds.Count == 0)
        {
            return RentalValidationResult.InvalidRequest(
                "At least one rental item must be selected."
            );
        }

        var rentalItemIds = new HashSet<int>();

        foreach (var rentalItemId in request.RentalItemIds)
        {
            if (rentalItemId <= 0)
            {
                return RentalValidationResult.InvalidRequest(
                    "Rental item IDs must be greater than zero."
                );
            }

            if (!rentalItemIds.Add(rentalItemId))
            {
                return RentalValidationResult.InvalidRequest(
                    $"Rental item ID {rentalItemId} is duplicated."
                );
            }
        }

        return ValidateCancellationReason(
            request.Reason,
            request.Notes
        );
    }

    // Validate parent rental for cancellation
    private static RentalValidationResult
        ValidateRentalForCancellation(Rental rental)
    {
        ArgumentNullException.ThrowIfNull(rental);

        if (rental.Status != RentalStatus.Active)
        {
            return RentalValidationResult.Conflict(
                "Only active rentals can be cancelled " +
                "or have their reserved items cancelled."
            );
        }

        return RentalValidationResult.Success();
    }

    // Validate an individual rental item for cancellation
    private static RentalValidationResult
        ValidateItemForCancellation(RentalItem rentalItem)
    {
        ArgumentNullException.ThrowIfNull(rentalItem);

        if (rentalItem.Status != RentalItemStatus.Reserved)
        {
            return RentalValidationResult.Conflict(
                $"Rental item {rentalItem.Id} cannot be cancelled " +
                $"because its status is {rentalItem.Status}. " +
                "Only reserved rental items can be cancelled."
            );
        }

        return RentalValidationResult.Success();
    }

    // Prepare and validate selected rental items for cancellation
    private async Task<RentalServiceResult<List<RentalItem>>>
        PrepareCancellationItemsAsync(
            Rental rental,
            List<int> rentalItemIds)
    {
        // Build a lookup of items belonging to this rental
        var rentalItemsById = rental.RentalItems
            .ToDictionary(item => item.Id);

        var preparedItems = new List<RentalItem>();

        foreach (var rentalItemId in rentalItemIds)
        {
            // Check whether the item belongs to this rental
            if (!rentalItemsById.TryGetValue(
                rentalItemId,
                out var rentalItem))
            {
                // Determine whether the item exists elsewhere
                var itemExists = await _context.RentalItems
                    .AnyAsync(item =>
                        item.Id == rentalItemId
                    );

                if (!itemExists)
                {
                    return RentalServiceResult<List<RentalItem>>
                        .NotFound(
                            $"Rental item {rentalItemId} does not exist."
                        );
                }

                return RentalServiceResult<List<RentalItem>>
                    .InvalidRequest(
                        $"Rental item {rentalItemId} does not " +
                        $"belong to rental {rental.Id}."
                    );
            }

            // Validate cancellation eligibility
            var itemValidation =
                ValidateItemForCancellation(rentalItem);

            if (!itemValidation.IsValid)
            {
                return RentalServiceResult<List<RentalItem>>
                    .Failure(itemValidation);
            }

            // Add validated item to the prepared collection
            preparedItems.Add(rentalItem);
        }

        return RentalServiceResult<List<RentalItem>>
            .Success(preparedItems);
    }

    // Apply cancellation to a reserved rental item
    private static void ApplyCancellation(
        RentalItem rentalItem,
        RentalCancellationReason reason,
        string? notes,
        DateTime utcNow)
    {
        ArgumentNullException.ThrowIfNull(rentalItem);

        if (rentalItem.Status != RentalItemStatus.Reserved)
        {
            throw new InvalidOperationException(
                "Only reserved rental items can be cancelled."
            );
        }

        // Update rental item status
        rentalItem.Status = RentalItemStatus.Cancelled;

        // Record cancellation information
        rentalItem.CancelledAt = utcNow;

        rentalItem.CancellationReason = reason;

        rentalItem.CancellationNotes =
            string.IsNullOrWhiteSpace(notes)
                ? null
                : notes.Trim();

        // Update timestamp
        rentalItem.UpdatedAt = utcNow;
    }

    // Cancel selected reserved rental items
    public async Task<RentalServiceResult<RentalOperationResponse>>
        CancelRentalItemsAsync(
            RentalItemsCancellationRequest request)
    {
        // Validate request before starting transaction
        var requestValidation =
            ValidateItemsCancellationRequest(request);

        if (!requestValidation.IsValid)
        {
            return RentalServiceResult<
                RentalOperationResponse>
                .Failure(requestValidation);
        }

        return await _transactionService.ExecuteAsync<
            RentalServiceResult<RentalOperationResponse>>(
            async () =>
            {
                // Capture timestamp and business date
                var utcNow =
                    _businessDateProvider.GetUtcNow();

                var today =
                    _businessDateProvider.GetBusinessDate(
                        new DateTimeOffset(utcNow)
                    );

                // Load complete parent rental
                var rental = await FindRentalAsync(
                    request.RentalId,
                    trackChanges: true
                );

                if (rental == null)
                {
                    return RentalServiceResult<
                        RentalOperationResponse>
                        .NotFound(
                            "Rental does not exist."
                        );
                }

                // Validate parent rental
                var rentalValidation =
                    ValidateRentalForCancellation(rental);

                if (!rentalValidation.IsValid)
                {
                    return RentalServiceResult<
                        RentalOperationResponse>
                        .Failure(rentalValidation);
                }

                // Prepare and validate selected rental items
                var preparationResult =
                    await PrepareCancellationItemsAsync(
                        rental,
                        request.RentalItemIds
                    );

                if (!preparationResult.IsSuccess)
                {
                    return preparationResult
                        .ConvertFailure<RentalOperationResponse>();
                }

                var preparedItems = preparationResult.Data!;

                // Apply cancellation to all validated items
                foreach (var rentalItem in preparedItems)
                {
                    ApplyCancellation(
                        rentalItem,
                        request.Reason!.Value,
                        request.Notes,
                        utcNow
                    );
                }

                // Recalculate parent rental status
                RecalculateRentalStatus(
                    rental,
                    utcNow
                );

                // Save all changes atomically
                await _context.SaveChangesAsync();

                // Generate operation response
                var response = MapRentalOperation(
                    rental,
                    preparedItems,
                    "Rental items cancelled successfully.",
                    today
                );

                return RentalServiceResult<
                    RentalOperationResponse>
                    .Success(response);
            }
        );
    }

    // Validate whether an entire rental can be cancelled
    private static RentalValidationResult
        ValidateEntireRentalCancellation(Rental rental)
    {
        ArgumentNullException.ThrowIfNull(rental);

        // Validate parent rental status
        var rentalValidation =
            ValidateRentalForCancellation(rental);

        if (!rentalValidation.IsValid)
        {
            return rentalValidation;
        }

        // Check for items that prevent entire cancellation
        var hasNonCancellableItems = rental.RentalItems
            .Any(item =>
                item.Status != RentalItemStatus.Reserved &&
                item.Status != RentalItemStatus.Cancelled
            );

        if (hasNonCancellableItems)
        {
            return RentalValidationResult.Conflict(
                "The entire rental cannot be cancelled because " +
                "it contains borrowed or returned items. " +
                "Cancel the remaining reserved items individually."
            );
        }

        // Ensure there are remaining reserved items
        var hasReservedItems = rental.RentalItems
            .Any(item =>
                item.Status == RentalItemStatus.Reserved
            );

        if (!hasReservedItems)
        {
            return RentalValidationResult.Conflict(
                "The rental has no remaining reserved items " +
                "to cancel."
            );
        }

        return RentalValidationResult.Success();
    }

    // Cancel an entire rental
    public async Task<RentalServiceResult<RentalOperationResponse>>
        CancelRentalAsync(
            int rentalId,
            RentalCancellationRequest request)
    {
        // Validate request before starting transaction
        var requestValidation =
            ValidateRentalCancellationRequest(
                rentalId,
                request
            );

        if (!requestValidation.IsValid)
        {
            return RentalServiceResult<
                RentalOperationResponse>
                .Failure(requestValidation);
        }

        return await _transactionService.ExecuteAsync<
            RentalServiceResult<RentalOperationResponse>>(
            async () =>
            {
                // Capture timestamp and business date
                var utcNow =
                    _businessDateProvider.GetUtcNow();

                var today =
                    _businessDateProvider.GetBusinessDate(
                        new DateTimeOffset(utcNow)
                    );

                // Load complete parent rental
                var rental = await FindRentalAsync(
                    rentalId,
                    trackChanges: true
                );

                if (rental == null)
                {
                    return RentalServiceResult<
                        RentalOperationResponse>
                        .NotFound(
                            "Rental does not exist."
                        );
                }

                // Validate entire rental cancellation
                var rentalValidation =
                    ValidateEntireRentalCancellation(rental);

                if (!rentalValidation.IsValid)
                {
                    return RentalServiceResult<
                        RentalOperationResponse>
                        .Failure(rentalValidation);
                }

                // Select remaining reserved items
                var reservedItems = rental.RentalItems
                    .Where(item =>
                        item.Status == RentalItemStatus.Reserved
                    )
                    .ToList();

                // Cancel all remaining reserved items
                foreach (var rentalItem in reservedItems)
                {
                    ApplyCancellation(
                        rentalItem,
                        request.Reason!.Value,
                        request.Notes,
                        utcNow
                    );
                }

                // Recalculate parent rental status
                RecalculateRentalStatus(
                    rental,
                    utcNow
                );

                // Save all changes atomically
                await _context.SaveChangesAsync();

                // Generate operation response
                var response = MapRentalOperation(
                    rental,
                    reservedItems,
                    "Rental cancelled successfully.",
                    today
                );

                return RentalServiceResult<
                    RentalOperationResponse>
                    .Success(response);
            }
        );
    }

    // Validate shared payment and refund transaction details
    private RentalValidationResult
        ValidateFinancialTransactionDetails(
            decimal amount,
            PaymentMethod? method)
    {
        if (amount <= 0m)
        {
            return RentalValidationResult.InvalidRequest(
                "Amount must be greater than zero."
            );
        }

        if (amount > 9999999999999999.99m)
        {
            return RentalValidationResult.InvalidRequest(
                "Amount exceeds the maximum supported value."
            );
        }

        if (!_pricingService.HasValidMoneyPrecision(amount))
        {
            return RentalValidationResult.InvalidRequest(
                "Amount cannot have more than two decimal places."
            );
        }

        if (!method.HasValue)
        {
            return RentalValidationResult.InvalidRequest(
                "Payment method is required."
            );
        }

        if (!Enum.IsDefined(method.Value))
        {
            return RentalValidationResult.InvalidRequest(
                "Invalid payment method."
            );
        }

        return RentalValidationResult.Success();
    }

    // Validate rental payment request
    private RentalValidationResult ValidatePaymentRequest(
        int rentalId,
        RentalPaymentRequest? request)
    {
        if (rentalId <= 0)
        {
            return RentalValidationResult.InvalidRequest(
                "Rental ID must be greater than zero."
            );
        }

        if (request == null)
        {
            return RentalValidationResult.InvalidRequest(
                "Payment request is required."
            );
        }

        // Validate shared financial transaction details
        var transactionValidation =
            ValidateFinancialTransactionDetails(
                request.Amount,
                request.Method
            );

        if (!transactionValidation.IsValid)
        {
            return transactionValidation;
        }

        // Validate optional payment notes
        if (request.Notes != null &&
            request.Notes.Length > 1000)
        {
            return RentalValidationResult.InvalidRequest(
                "Payment notes cannot exceed 1000 characters."
            );
        }

        return RentalValidationResult.Success();
    }

    // Validate rental refund request
    private RentalValidationResult ValidateRefundRequest(
        int paymentId,
        RentalRefundRequest? request)
    {
        if (paymentId <= 0)
        {
            return RentalValidationResult.InvalidRequest(
                "Payment ID must be greater than zero."
            );
        }

        if (request == null)
        {
            return RentalValidationResult.InvalidRequest(
                "Refund request is required."
            );
        }

        // Validate shared financial transaction details
        var transactionValidation =
            ValidateFinancialTransactionDetails(
                request.Amount,
                request.Method
            );

        if (!transactionValidation.IsValid)
        {
            return transactionValidation;
        }

        // Refund reason is mandatory
        if (string.IsNullOrWhiteSpace(request.Reason))
        {
            return RentalValidationResult.InvalidRequest(
                "Refund reason is required."
            );
        }

        if (request.Reason.Length > 1000)
        {
            return RentalValidationResult.InvalidRequest(
                "Refund reason cannot exceed 1000 characters."
            );
        }

        return RentalValidationResult.Success();
    }

    // Retrieve rental payment and refund history
    public async Task<RentalServiceResult<List<RentalPaymentResponse>>>
        GetRentalPaymentsAsync(int rentalId)
    {
        // Validate rental ID
        if (rentalId <= 0)
        {
            return RentalServiceResult<List<RentalPaymentResponse>>
                .InvalidRequest(
                    "Rental ID must be greater than zero."
                );
        }

        // Check whether the rental exists
        var rentalExists = await _context.Rentals
            .AnyAsync(rental => rental.Id == rentalId);

        if (!rentalExists)
        {
            return RentalServiceResult<List<RentalPaymentResponse>>
                .NotFound(
                    "Rental does not exist."
                );
        }

        // Retrieve payments and associated refunds
        var payments = await _context.RentalPayments
            .AsNoTracking()
            .Include(payment => payment.Refunds)
            .Where(payment => payment.RentalId == rentalId)
            .OrderByDescending(payment => payment.PaidAt)
            .ThenByDescending(payment => payment.Id)
            .ToListAsync();

        // Map payment records to response DTOs
        var response = payments
            .Select(payment => MapRentalPayment(payment))
            .ToList();

        return RentalServiceResult<List<RentalPaymentResponse>>
            .Success(response);
    }

    // Validate payment against the current outstanding balance
    private static RentalValidationResult ValidatePaymentAmount(
        RentalFinancialSummaryResponse financialSummary,
        decimal amount)
    {
        ArgumentNullException.ThrowIfNull(financialSummary);

        // Ensure the rental has an outstanding balance
        if (financialSummary.OutstandingBalance <= 0m)
        {
            return RentalValidationResult.Conflict(
                "The rental has no outstanding balance to pay."
            );
        }

        // Prevent overpayment
        if (amount > financialSummary.OutstandingBalance)
        {
            return RentalValidationResult.Conflict(
                "Payment amount exceeds the current " +
                "outstanding balance."
            );
        }

        return RentalValidationResult.Success();
    }

    // Create a new rental payment record
    private static RentalPayment CreatePayment(
        Rental rental,
        RentalPaymentRequest request,
        DateTime utcNow)
    {
        ArgumentNullException.ThrowIfNull(rental);
        ArgumentNullException.ThrowIfNull(request);

        if (!request.Method.HasValue)
        {
            throw new InvalidOperationException(
                "Payment method is required."
            );
        }

        return new RentalPayment
        {
            RentalId = rental.Id,

            Rental = rental,

            Amount = request.Amount,

            Method = request.Method.Value,

            Notes = string.IsNullOrWhiteSpace(request.Notes)
                ? null
                : request.Notes.Trim(),

            PaidAt = utcNow,

            CreatedAt = utcNow
        };
    }

    // Record a payment against a rental
    public async Task<RentalServiceResult<RentalOperationResponse>>
        RecordPaymentAsync(
            int rentalId,
            RentalPaymentRequest request)
    {
        // Validate request before starting transaction
        var requestValidation =
            ValidatePaymentRequest(
                rentalId,
                request
            );

        if (!requestValidation.IsValid)
        {
            return RentalServiceResult<
                RentalOperationResponse>
                .Failure(requestValidation);
        }

        return await _transactionService.ExecuteAsync<
            RentalServiceResult<RentalOperationResponse>>(
            async () =>
            {
                // Capture timestamp and business date
                var utcNow =
                    _businessDateProvider.GetUtcNow();

                var today =
                    _businessDateProvider.GetBusinessDate(
                        new DateTimeOffset(utcNow)
                    );

                // Load complete parent rental
                var rental = await FindRentalAsync(
                    rentalId,
                    trackChanges: true
                );

                if (rental == null)
                {
                    return RentalServiceResult<
                        RentalOperationResponse>
                        .NotFound(
                            "Rental does not exist."
                        );
                }

                // Calculate current financial summary
                var financialSummary =
                    _pricingService.CalculateFinancialSummary(
                        rental,
                        today
                    );

                // Validate payment against outstanding balance
                var paymentValidation =
                    ValidatePaymentAmount(
                        financialSummary,
                        request.Amount
                    );

                if (!paymentValidation.IsValid)
                {
                    return RentalServiceResult<
                        RentalOperationResponse>
                        .Failure(paymentValidation);
                }

                // Create payment record
                var payment = CreatePayment(
                    rental,
                    request,
                    utcNow
                );

                // Attach payment to parent rental
                rental.Payments.Add(payment);

                // Register new payment with EF Core
                _context.RentalPayments.Add(payment);

                // Update parent rental timestamp
                rental.UpdatedAt = utcNow;

                // Save changes atomically
                await _context.SaveChangesAsync();

                // Generate updated operation response
                var response = MapRentalOperation(
                    rental,
                    Array.Empty<RentalItem>(),
                    "Payment recorded successfully.",
                    today
                );

                return RentalServiceResult<
                    RentalOperationResponse>
                    .Success(response);
            }
        );
    }

    // Find the complete parent rental for an existing payment
    private async Task<Rental?> FindRentalForPaymentAsync(
        int paymentId)
    {
        // Find the rental ID associated with the payment
        var rentalId = await _context.RentalPayments
            .AsNoTracking()
            .Where(payment => payment.Id == paymentId)
            .Select(payment => (int?)payment.RentalId)
            .FirstOrDefaultAsync();

        // Original payment does not exist
        if (!rentalId.HasValue)
        {
            return null;
        }

        // Load complete tracked parent rental
        return await FindRentalAsync(
            rentalId.Value,
            trackChanges: true
        );
    }

    // Calculate remaining refundable amount of a payment
    private static decimal CalculateRemainingRefundableAmount(
        RentalPayment payment)
    {
        ArgumentNullException.ThrowIfNull(payment);

        // Calculate total refunds against this payment
        var totalRefunded = payment.Refunds
            .Sum(refund => refund.Amount);

        // Protect against inconsistent financial records
        if (payment.Amount <= 0m ||
            totalRefunded < 0m ||
            totalRefunded > payment.Amount)
        {
            throw new InvalidOperationException(
                "The payment contains inconsistent " +
                "financial records."
            );
        }

        return payment.Amount - totalRefunded;
    }

    // Validate refund against rental and payment financial limits
    private static RentalValidationResult ValidateRefundAmount(
        RentalFinancialSummaryResponse financialSummary,
        RentalPayment payment,
        decimal amount)
    {
        ArgumentNullException.ThrowIfNull(financialSummary);
        ArgumentNullException.ThrowIfNull(payment);

        // Ensure the rental has a refund due
        if (financialSummary.RefundDue <= 0m)
        {
            return RentalValidationResult.Conflict(
                "The rental has no refundable balance."
            );
        }

        // Calculate remaining refundable amount
        var remainingRefundableAmount =
            CalculateRemainingRefundableAmount(payment);

        // Ensure the original payment is not fully refunded
        if (remainingRefundableAmount <= 0m)
        {
            return RentalValidationResult.Conflict(
                "The original payment has already been " +
                "fully refunded."
            );
        }

        // Prevent refunding more than the original payment
        if (amount > remainingRefundableAmount)
        {
            return RentalValidationResult.Conflict(
                "Refund amount exceeds the original " +
                "payment's remaining refundable amount."
            );
        }

        // Prevent refunding more than the rental refund due
        if (amount > financialSummary.RefundDue)
        {
            return RentalValidationResult.Conflict(
                "Refund amount exceeds the rental's " +
                "current refund due."
            );
        }

        return RentalValidationResult.Success();
    }

    // Create a new rental refund record
    private static RentalRefund CreateRefund(
        RentalPayment payment,
        RentalRefundRequest request,
        DateTime utcNow)
    {
        ArgumentNullException.ThrowIfNull(payment);
        ArgumentNullException.ThrowIfNull(request);

        if (!request.Method.HasValue)
        {
            throw new InvalidOperationException(
                "Refund method is required."
            );
        }

        if (string.IsNullOrWhiteSpace(request.Reason))
        {
            throw new InvalidOperationException(
                "Refund reason is required."
            );
        }

        return new RentalRefund
        {
            RentalPaymentId = payment.Id,

            RentalPayment = payment,

            Amount = request.Amount,

            Method = request.Method.Value,

            Reason = request.Reason.Trim(),

            RefundedAt = utcNow,

            CreatedAt = utcNow
        };
    }

    // Record a refund against an existing rental payment
    public async Task<RentalServiceResult<RentalOperationResponse>>
        RecordRefundAsync(
            int paymentId,
            RentalRefundRequest request)
    {
        // Validate request before starting transaction
        var requestValidation =
            ValidateRefundRequest(
                paymentId,
                request
            );

        if (!requestValidation.IsValid)
        {
            return RentalServiceResult<
                RentalOperationResponse>
                .Failure(requestValidation);
        }

        return await _transactionService.ExecuteAsync<
            RentalServiceResult<RentalOperationResponse>>(
            async () =>
            {
                // Capture timestamp and business date
                var utcNow =
                    _businessDateProvider.GetUtcNow();

                var today =
                    _businessDateProvider.GetBusinessDate(
                        new DateTimeOffset(utcNow)
                    );

                // Load complete parent rental
                var rental =
                    await FindRentalForPaymentAsync(
                        paymentId
                    );

                if (rental == null)
                {
                    return RentalServiceResult<
                        RentalOperationResponse>
                        .NotFound(
                            "Original payment does not exist."
                        );
                }

                // Locate original payment
                var payment = rental.Payments
                    .FirstOrDefault(
                        payment => payment.Id == paymentId
                    );

                if (payment == null)
                {
                    return RentalServiceResult<
                        RentalOperationResponse>
                        .NotFound(
                            "Original payment does not exist."
                        );
                }

                // Calculate current financial summary
                var financialSummary =
                    _pricingService.CalculateFinancialSummary(
                        rental,
                        today
                    );

                // Validate both refundable limits
                var refundValidation =
                    ValidateRefundAmount(
                        financialSummary,
                        payment,
                        request.Amount
                    );

                if (!refundValidation.IsValid)
                {
                    return RentalServiceResult<
                        RentalOperationResponse>
                        .Failure(refundValidation);
                }

                // Create refund record
                var refund = CreateRefund(
                    payment,
                    request,
                    utcNow
                );

                // Attach refund to original payment
                payment.Refunds.Add(refund);

                // Register new refund with EF Core
                _context.RentalRefunds.Add(refund);

                // Update parent rental timestamp
                rental.UpdatedAt = utcNow;

                // Save changes atomically
                await _context.SaveChangesAsync();

                // Generate updated operation response
                var response = MapRentalOperation(
                    rental,
                    Array.Empty<RentalItem>(),
                    "Refund recorded successfully.",
                    today
                );

                return RentalServiceResult<
                    RentalOperationResponse>
                    .Success(response);
            }
        );
    }
}