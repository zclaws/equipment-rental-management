
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using server.Data;
using server.Models;
using server.DTOs;
using server.Services;

namespace server.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CategoriesController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly TransactionService _transactionService;

    public CategoriesController(
        AppDbContext context,
        TransactionService transactionService)
    {
        _context = context;
        _transactionService = transactionService;
    }

    // GET: api/Categories
    [HttpGet]
    public async Task<IActionResult> GetCategories()
    {
        var categories = await _context.Categories
            .OrderBy(c => c.Name)
            .Select(c => new
            {
                c.Id,
                c.Name,
                c.Description,
                EquipmentCount = c.Equipment.Count
            })
            .ToListAsync();

        return Ok(categories);
    }

    // GET: api/Categories/1
    [HttpGet("{id}")]
    public async Task<IActionResult> GetCategoryById(int id)
    {
        var category = await _context.Categories
            .Where(c => c.Id == id)
            .Select(c => new
            {
                c.Id,
                c.Name,
                c.Description,
                EquipmentCount = c.Equipment.Count
            })
            .FirstOrDefaultAsync();

        if (category == null)
            return NotFound("Category does not exist.");

        return Ok(category);
    }

    // POST: api/Categories
    [HttpPost]
    public async Task<IActionResult> CreateCategory(
        CategoryRequest request)
    {
        return await _transactionService
            .ExecuteAsync<IActionResult>(async () =>
        {
            var name = request.Name.Trim();

            if (string.IsNullOrWhiteSpace(name))
                return BadRequest("Category name is required.");

            var nameExists = await _context.Categories
                .AnyAsync(c => c.Name == name);

            if (nameExists)
                return Conflict(
                    "A category with this name already exists.");

            var category = new Category
            {
                Name = name,
                Description = request.Description?.Trim()
            };

            _context.Categories.Add(category);

            await _context.SaveChangesAsync();

            return CreatedAtAction(
                nameof(GetCategoryById),
                new { id = category.Id },
                new
                {
                    category.Id,
                    category.Name,
                    category.Description,
                    EquipmentCount = 0
                });
        });
    }

    // PUT: api/Categories/1
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateCategory(
        int id,
        CategoryRequest request)
    {
        return await _transactionService
            .ExecuteAsync<IActionResult>(async () =>
        {
            var category = await _context.Categories
                .FindAsync(id);

            if (category == null)
                return NotFound("Category does not exist.");

            var name = request.Name.Trim();

            if (string.IsNullOrWhiteSpace(name))
                return BadRequest("Category name is required.");

            var nameExists = await _context.Categories
                .AnyAsync(c =>
                    c.Id != id &&
                    c.Name == name);

            if (nameExists)
                return Conflict(
                    "A category with this name already exists.");

            category.Name = name;
            category.Description =
                request.Description?.Trim();

            await _context.SaveChangesAsync();

            return NoContent();
        });
    }

    // DELETE: api/Categories/1
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteCategory(int id)
    {
        return await _transactionService
            .ExecuteAsync<IActionResult>(async () =>
        {
            var category = await _context.Categories
                .FindAsync(id);

            if (category == null)
                return NotFound("Category does not exist.");

            var hasEquipment = await _context.Equipment
                .AnyAsync(e => e.CategoryId == id);

            if (hasEquipment)
                return Conflict(
                    "This category contains equipment " +
                    "and cannot be deleted.");

            _context.Categories.Remove(category);

            await _context.SaveChangesAsync();

            return NoContent();
        });
    }
}
