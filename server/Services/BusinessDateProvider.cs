namespace server.Services;

public class BusinessDateProvider
{
    private readonly TimeProvider _timeProvider;
    private readonly TimeZoneInfo _businessTimeZone;

    public BusinessDateProvider(TimeProvider timeProvider)
    {
        _timeProvider = timeProvider;

        _businessTimeZone = TimeZoneInfo.FindSystemTimeZoneById(
            "America/Toronto"
        );
    }

    public DateTime GetUtcNow()
    {
        return _timeProvider.GetUtcNow().UtcDateTime;
    }

    public DateTimeOffset GetBusinessNow()
    {
        return TimeZoneInfo.ConvertTime(
            _timeProvider.GetUtcNow(),
            _businessTimeZone
        );
    }

    public DateOnly GetToday()
    {
        return DateOnly.FromDateTime(
            GetBusinessNow().DateTime
        );
    }

    public DateOnly GetBusinessDate(DateTimeOffset timestamp)
    {
        var businessTime = TimeZoneInfo.ConvertTime(
            timestamp,
            _businessTimeZone
        );

        return DateOnly.FromDateTime(businessTime.DateTime);
    }
    
    public DateTime GetUtcStartOfDay(DateOnly date)
    {
        var localDateTime = date.ToDateTime(
            TimeOnly.MinValue,
            DateTimeKind.Unspecified
        );

        return TimeZoneInfo.ConvertTimeToUtc(
            localDateTime,
            _businessTimeZone
        );
    }
}