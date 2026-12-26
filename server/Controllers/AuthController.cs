using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using server.DTOs.Auth;
using server.Services;

namespace server.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class AuthController : ControllerBase
{
  private readonly AuthService _authService;

  public AuthController(AuthService authService)
  {
    _authService = authService;
  }

  // =========================
  // Login
  // =========================

  [HttpPost("login")]
  [AllowAnonymous]
  [EnableRateLimiting("LoginPolicy")]
  public async Task<ActionResult<LoginResponse>> Login(
          LoginRequest request,
          CancellationToken cancellationToken)
  {
    var response = await _authService.LoginAsync(
        request,
        cancellationToken);

    if (response == null)
    {
      return Unauthorized(new
      {
        message = "Invalid username or password."
      });
    }

    return Ok(response);
  }

  // =========================
  // Current user
  // =========================

  [HttpGet("me")]
  public async Task<ActionResult<UserResponse>> GetCurrentUser(
      CancellationToken cancellationToken)
  {
    var userIdClaim = User.FindFirstValue(
        ClaimTypes.NameIdentifier);

    if (!int.TryParse(userIdClaim, out var userId) ||
        userId <= 0)
    {
      return Unauthorized(new
      {
        message = "Invalid authentication token."
      });
    }

    var user = await _authService.GetCurrentUserAsync(
        userId,
        cancellationToken);

    if (user == null)
    {
      return Unauthorized(new
      {
        message = "Your account is no longer available."
      });
    }

    return Ok(user);
  }

  // =========================
  // Change password
  // =========================

  [HttpPut("change-password")]
  [EnableRateLimiting("LoginPolicy")]
  public async Task<IActionResult> ChangePassword(
      ChangePasswordRequest request,
      CancellationToken cancellationToken)
  {
    var userIdClaim = User.FindFirstValue(
        ClaimTypes.NameIdentifier);

    var authVersionClaim = User.FindFirstValue(
        "auth_version");

    if (!int.TryParse(userIdClaim, out var userId) ||
        userId <= 0 ||
        !int.TryParse(authVersionClaim, out var authVersion) ||
        authVersion <= 0)
    {
      return Unauthorized(new
      {
        message = "Invalid authentication token."
      });
    }

    try
    {
      var success = await _authService.ChangePasswordAsync(
          userId,
          authVersion,
          request,
          cancellationToken);

      if (!success)
      {
        return Unauthorized(new
        {
          message = "Your session is no longer valid. Please log in again."
        });
      }

      return Ok(new
      {
        message = "Password changed successfully. Please log in again."
      });
    }
    catch (ArgumentException ex)
    {
      return BadRequest(new
      {
        message = ex.Message
      });
    }
  }
}