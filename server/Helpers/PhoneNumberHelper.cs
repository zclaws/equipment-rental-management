using PhoneNumbers;

namespace server.Helpers;

public static class PhoneNumberHelper
{
    private static readonly PhoneNumberUtil PhoneUtil =
        PhoneNumberUtil.GetInstance();

    public static bool TryNormalize(
        string? phone,
        out string? normalizedPhone)
    {
        normalizedPhone = null;

        if (string.IsNullOrWhiteSpace(phone))
        {
            return true;
        }

        try
        {
            var parsedPhone = PhoneUtil.Parse(phone.Trim(), "CA");

            if (!PhoneUtil.IsValidNumber(parsedPhone) ||
                parsedPhone.HasExtension)
            {
                return false;
            }

            normalizedPhone = PhoneUtil.Format(
                parsedPhone,
                PhoneNumberFormat.E164
            );

            return true;
        }
        catch (NumberParseException)
        {
            return false;
        }
    }
}