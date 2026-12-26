using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using server.DTOs.Auth;
using server.DTOs.Staff;
using server.Services;

namespace server.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Policy = "AdminOnly")]
public class StaffController : ControllerBase
{
  private readonly StaffService _staffService;

  public StaffController(StaffService staffService)
  {
    _staffService = staffService;
  }

  // GET: api/Staff
  [HttpGet]
  public async Task<ActionResult<List<UserResponse>>> GetStaff(
      CancellationToken cancellationToken)
  {
    var users = await _staffService.GetStaffAsync(
        cancellationToken);

    return Ok(users);
  }

  // GET: api/Staff/1
  [HttpGet("{id:int}")]
  public async Task<ActionResult<UserResponse>> GetStaffById(
      int id,
      CancellationToken cancellationToken)
  {
    var user = await _staffService.GetStaffByIdAsync(
        id,
        cancellationToken);

    if (user == null)
    {
      return NotFound(new
      {
        message = "Staff account not found."
      });
    }

    return Ok(user);
  }

  // POST: api/Staff
  [HttpPost]
  public async Task<ActionResult<UserResponse>> CreateStaff(
      CreateStaffRequest request,
      CancellationToken cancellationToken)
  {
    try
    {
      var user = await _staffService.CreateStaffAsync(
          request,
          cancellationToken);

      return CreatedAtAction(
          nameof(GetStaffById),
          new { id = user.Id },
          user);
    }
    catch (ArgumentException ex)
    {
      return BadRequest(new { message = ex.Message });
    }
    catch (InvalidOperationException ex)
    {
      return Conflict(new { message = ex.Message });
    }
    catch (DbUpdateException ex) when (
        IsUsernameConflict(ex))
    {
      return Conflict(new
      {
        message = "An account with this username already exists."
      });
    }
  }

  // PUT: api/Staff/1
  [HttpPut("{id:int}")]
  public async Task<ActionResult<UserResponse>> UpdateStaff(
      int id,
      UpdateStaffRequest request,
      CancellationToken cancellationToken)
  {
    try
    {
      var user = await _staffService.UpdateStaffAsync(
          id,
          request,
          cancellationToken);

      if (user == null)
      {
        return NotFound(new
        {
          message = "Staff account not found."
        });
      }

      return Ok(user);
    }
    catch (ArgumentException ex)
    {
      return BadRequest(new { message = ex.Message });
    }
    catch (InvalidOperationException ex)
    {
      return Conflict(new { message = ex.Message });
    }
    catch (DbUpdateException ex) when (
        IsUsernameConflict(ex))
    {
      return Conflict(new
      {
        message = "An account with this username already exists."
      });
    }
  }

  private static bool IsUsernameConflict(
    DbUpdateException exception)
  {
    return exception.InnerException is PostgresException postgresException &&
           postgresException.SqlState == PostgresErrorCodes.UniqueViolation &&
           postgresException.ConstraintName ==
               "IX_Users_UniqueNormalizedUsername";
  }

  private int? GetCurrentUserId()
  {
    var userIdClaim = User.FindFirstValue(
        ClaimTypes.NameIdentifier);

    if (!int.TryParse(userIdClaim, out var userId) ||
        userId <= 0)
    {
      return null;
    }

    return userId;
  }

  // PATCH: api/Staff/2/role
  [HttpPatch("{id:int}/role")]
  public async Task<ActionResult<UserResponse>> UpdateStaffRole(
      int id,
      UpdateStaffRoleRequest request,
      CancellationToken cancellationToken)
  {
    var currentUserId = GetCurrentUserId();

    if (!currentUserId.HasValue)
    {
      return Unauthorized(new
      {
        message = "Invalid authentication token."
      });
    }

    try
    {
      var user = await _staffService.UpdateStaffRoleAsync(
          id,
          currentUserId.Value,
          request,
          cancellationToken);

      if (user == null)
      {
        return NotFound(new
        {
          message = "Staff account not found."
        });
      }

      return Ok(user);
    }
    catch (ArgumentException ex)
    {
      return BadRequest(new { message = ex.Message });
    }
    catch (InvalidOperationException ex)
    {
      return Conflict(new { message = ex.Message });
    }
    catch (UnauthorizedAccessException)
    {
      return Forbid();
    }
  }

  // PATCH: api/Staff/2/status
  [HttpPatch("{id:int}/status")]
  public async Task<ActionResult<UserResponse>> UpdateStaffStatus(
      int id,
      UpdateStaffStatusRequest request,
      CancellationToken cancellationToken)
  {
    var currentUserId = GetCurrentUserId();

    if (!currentUserId.HasValue)
    {
      return Unauthorized(new
      {
        message = "Invalid authentication token."
      });
    }

    try
    {
      var user = await _staffService.UpdateStaffStatusAsync(
          id,
          currentUserId.Value,
          request,
          cancellationToken);

      if (user == null)
      {
        return NotFound(new
        {
          message = "Staff account not found."
        });
      }

      return Ok(user);
    }
    catch (ArgumentException ex)
    {
      return BadRequest(new { message = ex.Message });
    }
    catch (InvalidOperationException ex)
    {
      return Conflict(new { message = ex.Message });
    }
    catch (UnauthorizedAccessException)
    {
      return Forbid();
    }
  }

  // PUT: api/Staff/2/password
  [HttpPut("{id:int}/password")]
  public async Task<ActionResult<UserResponse>> ResetStaffPassword(
      int id,
      ResetStaffPasswordRequest request,
      CancellationToken cancellationToken)
  {
    var currentUserId = GetCurrentUserId();

    if (!currentUserId.HasValue)
    {
      return Unauthorized(new
      {
        message = "Invalid authentication token."
      });
    }

    try
    {
      var user = await _staffService.ResetStaffPasswordAsync(
          id,
          currentUserId.Value,
          request,
          cancellationToken);

      if (user == null)
      {
        return NotFound(new
        {
          message = "Staff account not found."
        });
      }

      return Ok(user);
    }
    catch (ArgumentException ex)
    {
      return BadRequest(new { message = ex.Message });
    }
    catch (InvalidOperationException ex)
    {
      return Conflict(new { message = ex.Message });
    }
    catch (UnauthorizedAccessException)
    {
      return Forbid();
    }
  }
}