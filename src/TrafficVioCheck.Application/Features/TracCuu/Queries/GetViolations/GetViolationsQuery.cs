using MediatR;
using TrafficVioCheck.Application.Common.Models;
using TrafficVioCheck.Application.Features.TracCuu.Dtos;

namespace TrafficVioCheck.Application.Features.TracCuu.Queries.GetViolations;

public record GetViolationsQuery(string BienSo) : IRequest<ApiResponse<ViolationResultDto>>;
