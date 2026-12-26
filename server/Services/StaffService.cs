using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using System.Data;
using server.Data;
using server.DTOs.Auth;
using server.DTOs.Staff;
using server.Enums;
using server.Models;

namespace server.Services;

public class StaffService
{
  private readonly AppDbContext _context;
  private readonly IPasswordHasher<User> _passwordHasher;
  private readonly TimeProvider _timeProvider;

  public StaffService(
      AppDbContext context,
      IPasswordHasher<User> passwordHasher,
      TimeProvider timeProvider)
  {
    _context = context;
    _passwordHasher = passwordHasher;
    _timeProvider = timeProvider;
  }

  // Get all staff accounts
  public async Task<List<UserResponse>> GetStaffAsync(
      CancellationToken cancellationToken = default)
  {
    var users = await _context.Users
        .AsNoTracking()
        .OrderByDescending(u => u.IsActive)
        .ThenBy(u => u.LastName)
        .ThenBy(u => u.FirstName)
        .ThenBy(u => u.Id)
        .ToListAsync(cancellationToken);

    return users
        .Select(AuthService.MapUser)
        .ToList();
  }

  // Get a specific staff account
  public async Task<UserResponse?> GetStaffByIdAsync(
      int id,
      CancellationToken cancellationToken = default)
  {
    var user = await _context.Users
        .AsNoTracking()
        .SingleOrDefaultAsync(
            u => u.Id == id,
            cancellationToken);

    return user == null
        ? null
        : AuthService.MapUser(user);
  }

  // Create a new staff account
  public async Task<UserResponse> CreateStaffAsync(
      CreateStaffRequest request,
      CancellationToken cancellationToken = default)
  {
    var username = request.Username.Trim();
    var normalizedUsername =
        AuthService.NormalizeUsername(username);

    var firstName = request.FirstName.Trim();
    var lastName = request.LastName.Trim();

    ValidateStaffInformation(
        username,
        normalizedUsername,
        firstName,
        lastName);

    if (!request.Role.HasValue ||
        !Enum.IsDefined(request.Role.Value))
    {
      throw new ArgumentException(
          "A valid account role is required.");
    }

    var passwordError =
        PasswordValidator.Validate(request.Password);

    if (passwordError != null)
    {
      throw new ArgumentException(passwordError);
    }

    var usernameExists = await _context.Users.AnyAsync(
        u => u.NormalizedUsername == normalizedUsername,
        cancellationToken);

    if (usernameExists)
    {
      throw new InvalidOperationException(
          "An account with this username already exists.");
    }

    var now = _timeProvider.GetUtcNow().UtcDateTime;

    var user = new User
    {
      Username = username,
      NormalizedUsername = normalizedUsername,

      FirstName = firstName,
      LastName = lastName,

      Role = request.Role.Value,
      IsActive = true,

      CreatedAt = now,
      UpdatedAt = now,
      LastLoginAt = null
    };

    user.PasswordHash = _passwordHasher.HashPassword(
        user,
        request.Password);

    _context.Users.Add(user);

    await _context.SaveChangesAsync(cancellationToken);

    return AuthService.MapUser(user);
  }

  // Update staff account role
  public async Task<UserResponse?> UpdateStaffRoleAsync(
      int id,
      int currentUserId,
      UpdateStaffRoleRequest request,
      CancellationToken cancellationToken = default)
  {
    if (!request.Role.HasValue ||
        !Enum.IsDefined(request.Role.Value))
    {
      throw new ArgumentException(
          "A valid account role is required.");
    }

    await using var transaction =
        await _context.Database.BeginTransactionAsync(
            IsolationLevel.Serializable,
            cancellationToken);

    var currentAdmin = await _context.Users.AnyAsync(
        u => u.Id == currentUserId &&
             u.IsActive &&
             u.Role == UserRole.Admin,
        cancellationToken);

    if (!currentAdmin)
    {
      throw new UnauthorizedAccessException(
          "Administrator permissions are required.");
    }

    var user = await _context.Users
        .SingleOrDefaultAsync(
            u => u.Id == id,
            cancellationToken);

    if (user == null)
    {
      return null;
    }

    var newRole = request.Role.Value;

    // No changes required
    if (user.Role == newRole)
    {
      await transaction.CommitAsync(cancellationToken);

      return AuthService.MapUser(user);
    }

    // Prevent administrators from demoting themselves
    if (user.Id == currentUserId &&
        newRole != UserRole.Admin)
    {
      throw new InvalidOperationException(
          "You cannot demote your own administrator account.");
    }

    // Protect the last active administrator
    if (user.Role == UserRole.Admin &&
        user.IsActive &&
        newRole != UserRole.Admin)
    {
      var activeAdminCount = await _context.Users.CountAsync(
          u => u.Role == UserRole.Admin && u.IsActive,
          cancellationToken);

      if (activeAdminCount <= 1)
      {
        throw new InvalidOperationException(
            "At least one active administrator must remain.");
      }
    }

    user.Role = newRole;
    user.AuthVersion++;
    user.UpdatedAt = _timeProvider.GetUtcNow().UtcDateTime;

    await _context.SaveChangesAsync(cancellationToken);

    await transaction.CommitAsync(cancellationToken);

    return AuthService.MapUser(user);
  }

  // Activate or deactivate a staff account
  public async Task<UserResponse?> UpdateStaffStatusAsync(
      int id,
      int currentUserId,
      UpdateStaffStatusRequest request,
      CancellationToken cancellationToken = default)
  {
    if (!request.IsActive.HasValue)
    {
      throw new ArgumentException(
          "Account status is required.");
    }

    await using var transaction =
        await _context.Database.BeginTransactionAsync(
            IsolationLevel.Serializable,
            cancellationToken);

    var currentAdmin = await _context.Users.AnyAsync(
        u => u.Id == currentUserId &&
             u.IsActive &&
             u.Role == UserRole.Admin,
        cancellationToken);

    if (!currentAdmin)
    {
      throw new UnauthorizedAccessException(
          "Administrator permissions are required.");
    }

    var user = await _context.Users
        .SingleOrDefaultAsync(
            u => u.Id == id,
            cancellationToken);

    if (user == null)
    {
      return null;
    }

    var newStatus = request.IsActive.Value;

    // No changes required
    if (user.IsActive == newStatus)
    {
      await transaction.CommitAsync(cancellationToken);

      return AuthService.MapUser(user);
    }

    // Prevent administrators from deactivating themselves
    if (user.Id == currentUserId && !newStatus)
    {
      throw new InvalidOperationException(
          "You cannot deactivate your own account.");
    }

    // Protect the last active administrator
    if (user.Role == UserRole.Admin &&
        user.IsActive &&
        !newStatus)
    {
      var activeAdminCount = await _context.Users.CountAsync(
          u => u.Role == UserRole.Admin && u.IsActive,
          cancellationToken);

      if (activeAdminCount <= 1)
      {
        throw new InvalidOperationException(
            "At least one active administrator must remain.");
      }
    }

    user.IsActive = newStatus;

    if (!newStatus)
    {
      user.AuthVersion++;
    }

    user.UpdatedAt = _timeProvider.GetUtcNow().UtcDateTime;

    await _context.SaveChangesAsync(cancellationToken);

    await transaction.CommitAsync(cancellationToken);

    return AuthService.MapUser(user);
  }

  // Reset a staff account password
  public async Task<UserResponse?> ResetStaffPasswordAsync(
      int id,
      int currentUserId,
      ResetStaffPasswordRequest request,
      CancellationToken cancellationToken = default)
  {
    var passwordError =
        PasswordValidator.Validate(request.NewPassword);

    if (passwordError != null)
    {
      throw new ArgumentException(passwordError);
    }

    await using var transaction =
        await _context.Database.BeginTransactionAsync(
            IsolationLevel.Serializable,
            cancellationToken);

    var currentAdmin = await _context.Users.AnyAsync(
        u => u.Id == currentUserId &&
             u.IsActive &&
             u.Role == UserRole.Admin,
        cancellationToken);

    if (!currentAdmin)
    {
      throw new UnauthorizedAccessException(
          "Administrator permissions are required.");
    }

    var user = await _context.Users
        .SingleOrDefaultAsync(
            u => u.Id == id,
            cancellationToken);

    if (user == null)
    {
      return null;
    }

    // Administrators must use the change password feature
    // to change their own passwords
    if (user.Id == currentUserId)
    {
      throw new InvalidOperationException(
          "Use the change password feature to change your own password.");
    }

    user.PasswordHash = _passwordHasher.HashPassword(
        user,
        request.NewPassword);

    user.AuthVersion++;
    user.UpdatedAt = _timeProvider.GetUtcNow().UtcDateTime;

    await _context.SaveChangesAsync(cancellationToken);

    await transaction.CommitAsync(cancellationToken);

    return AuthService.MapUser(user);
  }

  private static void ValidateStaffInformation(
      string username,
      string normalizedUsername,
      string firstName,
      string lastName)
  {
    if (string.IsNullOrWhiteSpace(username) ||
        username.Length > 50 ||
        normalizedUsername.Length > 50)
    {
      throw new ArgumentException(
          "Username must contain between 1 and 50 characters.");
    }

    if (string.IsNullOrWhiteSpace(firstName) ||
        firstName.Length > 100)
    {
      throw new ArgumentException(
          "First name must contain between 1 and 100 characters.");
    }

    if (string.IsNullOrWhiteSpace(lastName) ||
        lastName.Length > 100)
    {
      throw new ArgumentException(
          "Last name must contain between 1 and 100 characters.");
    }
  }

  // Update staff account information
  public async Task<UserResponse?> UpdateStaffAsync(
      int id,
      UpdateStaffRequest request,
      CancellationToken cancellationToken = default)
  {
    var user = await _context.Users
        .SingleOrDefaultAsync(
            u => u.Id == id,
            cancellationToken);

    if (user == null)
    {
      return null;
    }

    var username = request.Username.Trim();
    var normalizedUsername =
        AuthService.NormalizeUsername(username);

    var firstName = request.FirstName.Trim();
    var lastName = request.LastName.Trim();

    ValidateStaffInformation(
        username,
        normalizedUsername,
        firstName,
        lastName);

    var usernameExists = await _context.Users.AnyAsync(
        u => u.NormalizedUsername == normalizedUsername &&
             u.Id != id,
        cancellationToken);

    if (usernameExists)
    {
      throw new InvalidOperationException(
          "An account with this username already exists.");
    }

    user.Username = username;
    user.NormalizedUsername = normalizedUsername;
    user.FirstName = firstName;
    user.LastName = lastName;

    user.UpdatedAt = _timeProvider.GetUtcNow().UtcDateTime;

    await _context.SaveChangesAsync(cancellationToken);

    return AuthService.MapUser(user);
  }
}