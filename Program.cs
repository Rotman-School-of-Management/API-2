using FacultyApi.Data;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// 1. Define the CORS policy
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontendApp", policy =>
    {
        policy.WithOrigins("http://localhost:4200", "https://fmgmt-2.rotman.utoronto.ca") // could be multiple 
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.AddControllers()
    .AddXmlSerializerFormatters();   // enables XML output

var app = builder.Build();

app.UseHttpsRedirection();
app.UseCors("AllowFrontendApp");
app.MapControllers();

app.Run();
